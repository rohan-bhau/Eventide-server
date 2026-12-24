import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { stripe } from "../../config/stripe";
import { AppError } from "../../utils/appError";
import type { CreateCheckoutInput } from "./booking.schema";

export const BOOKING_DETAIL_SELECT = {
  id: true,
  ticketCode: true,
  eventId: true,
  attendeeId: true,
  quantity: true,
  unitPrice: true,
  totalAmount: true,
  status: true,
  paymentStatus: true,
  stripeSessionId: true,
  paidAt: true,
  attendeeNote: true,
  createdAt: true,
  updatedAt: true,
  event: {
    select: {
      id: true,
      title: true,
      slug: true,
      category: true,
      venue: true,
      city: true,
      startDate: true,
      endDate: true,
      coverImage: true,
      organizerId: true,
    },
  },
  attendee: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.BookingSelect;

export type BookingDetail = Prisma.BookingGetPayload<{
  select: typeof BOOKING_DETAIL_SELECT;
}>;

function generateTicketCode(): string {
  return `EV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createCheckoutBooking(
  attendee: { id: string; email: string },
  input: CreateCheckoutInput
): Promise<{
  booking: BookingDetail;
  checkoutUrl: string | null;
  isFree: boolean;
}> {
  const event = await prisma.event.findUnique({
    where: { id: input.eventId },
  });

  if (!event || event.status !== "PUBLISHED") {
    throw new AppError(404, "Event is not available for booking");
  }

  if (event.endDate <= new Date()) {
    throw new AppError(400, "This event has already ended");
  }

  if (event.availableSeats < input.quantity) {
    throw new AppError(
      409,
      event.availableSeats === 0
        ? "This event is sold out"
        : `Only ${event.availableSeats} seats remaining`
    );
  }

  const ticketCode = generateTicketCode();
  const unitPrice = event.ticketPrice;
  const totalAmount = unitPrice * input.quantity;
  const note = input.attendeeNote || null;

  // Free events skip Stripe and reserve seats atomically in one transaction.
  if (totalAmount === 0) {
    const booking = await prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: event.id,
          availableSeats: { gte: input.quantity },
        },
        data: {
          availableSeats: { decrement: input.quantity },
        },
      });

      if (updated.count === 0) {
        throw new AppError(409, "Not enough seats remaining");
      }

      return tx.booking.create({
        data: {
          ticketCode,
          eventId: event.id,
          attendeeId: attendee.id,
          quantity: input.quantity,
          unitPrice: 0,
          totalAmount: 0,
          status: "PAID",
          paymentStatus: "PAID",
          paidAt: new Date(),
          attendeeNote: note,
        },
        select: BOOKING_DETAIL_SELECT,
      });
    });

    return { booking, checkoutUrl: null, isFree: true };
  }

  const pendingBooking = await prisma.booking.create({
    data: {
      ticketCode,
      eventId: event.id,
      attendeeId: attendee.id,
      quantity: input.quantity,
      unitPrice,
      totalAmount,
      status: "PENDING",
      paymentStatus: "UNPAID",
      attendeeNote: note,
    },
    select: BOOKING_DETAIL_SELECT,
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: attendee.email,
    line_items: [
      {
        quantity: input.quantity,
        price_data: {
          currency: "usd",
          unit_amount: unitPrice,
          product_data: {
            name: event.title,
            description: `${event.venue}, ${event.city}`,
            ...(event.coverImage ? { images: [event.coverImage] } : {}),
          },
        },
      },
    ],
    metadata: {
      bookingId: pendingBooking.id,
      eventId: event.id,
      attendeeId: attendee.id,
    },
    success_url: `${env.CLIENT_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.CLIENT_URL}/checkout/cancel?event=${encodeURIComponent(event.slug)}`,
  });

  const updatedBooking = await prisma.booking.update({
    where: { id: pendingBooking.id },
    data: { stripeSessionId: session.id },
    select: BOOKING_DETAIL_SELECT,
  });

  return {
    booking: updatedBooking,
    checkoutUrl: session.url,
    isFree: false,
  };
}
