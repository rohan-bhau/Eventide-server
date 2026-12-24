import type { Role } from "@prisma/client";
import type Stripe from "stripe";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";
import { AppError } from "../../utils/appError";
import {
  BOOKING_DETAIL_SELECT,
  type BookingDetail,
} from "../bookings/booking.service";

export async function confirmBookingPayment(
  stripeSessionId: string,
  stripePaymentIntentId?: string | null
): Promise<BookingDetail> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { stripeSessionId },
      select: BOOKING_DETAIL_SELECT,
    });

    if (!booking) {
      throw new AppError(404, "Booking not found for this payment session");
    }

    // Idempotency guard: repeated webhook or return-URL checks never double-deduct seats.
    if (booking.paymentStatus === "PAID") {
      return booking;
    }

    // Atomic conditional update prevents overselling under concurrent checkouts.
    const seatUpdate = await tx.event.updateMany({
      where: {
        id: booking.eventId,
        availableSeats: { gte: booking.quantity },
      },
      data: {
        availableSeats: { decrement: booking.quantity },
      },
    });

    if (seatUpdate.count === 0) {
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CANCELLED", paymentStatus: "FAILED" },
      });
      throw new AppError(
        409,
        "Seats sold out while payment was processing. Please contact support for a refund."
      );
    }

    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "PAID",
        paymentStatus: "PAID",
        paidAt: new Date(),
        ...(stripePaymentIntentId ? { stripePaymentIntentId } : {}),
      },
      select: BOOKING_DETAIL_SELECT,
    });
  });
}

export async function handleStripeWebhookEvent(
  rawBody: Buffer,
  signature: string | undefined
): Promise<void> {
  if (!signature) {
    throw new AppError(400, "Missing Stripe signature header");
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch {
    throw new AppError(400, "Invalid Stripe webhook signature");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid") {
      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id ?? null;
      await confirmBookingPayment(session.id, paymentIntentId);
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    await prisma.booking.updateMany({
      where: {
        stripeSessionId: session.id,
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
        paymentStatus: "FAILED",
      },
    });
  }
}

export async function verifyStripeSessionForUser(
  sessionId: string,
  actor: { id: string; role: Role }
): Promise<BookingDetail> {
  const existing = await prisma.booking.findUnique({
    where: { stripeSessionId: sessionId },
    select: { id: true, attendeeId: true },
  });

  if (!existing) {
    throw new AppError(404, "Booking not found for this payment session");
  }

  if (existing.attendeeId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(403, "You do not have permission to verify this booking");
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== "paid") {
    throw new AppError(400, "Payment has not been completed yet");
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  return confirmBookingPayment(session.id, paymentIntentId);
}
