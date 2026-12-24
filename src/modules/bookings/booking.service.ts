import crypto from "node:crypto";
import type { BookingStatus, Prisma, Role } from "@prisma/client";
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

const ORGANIZER_ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: [],
  CANCELLED: [],
};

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

export async function listMyBookings(
  attendeeId: string
): Promise<BookingDetail[]> {
  return prisma.booking.findMany({
    where: { attendeeId },
    orderBy: { createdAt: "desc" },
    select: BOOKING_DETAIL_SELECT,
  });
}

export async function getBookingById(
  bookingId: string,
  actor: { id: string; role: Role }
): Promise<BookingDetail> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: BOOKING_DETAIL_SELECT,
  });

  if (!booking) {
    throw new AppError(404, "Booking not found");
  }

  const canAccess =
    booking.attendeeId === actor.id ||
    booking.event.organizerId === actor.id ||
    actor.role === "ADMIN";

  if (!canAccess) {
    throw new AppError(403, "You do not have permission to view this booking");
  }

  return booking;
}

export async function listEventBookings(
  eventId: string,
  actor: { id: string; role: Role }
): Promise<BookingDetail[]> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, organizerId: true },
  });

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizerId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(
      403,
      "You can only view bookings for your own events"
    );
  }

  return prisma.booking.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
    select: BOOKING_DETAIL_SELECT,
  });
}

export async function updateBookingNote(
  bookingId: string,
  actor: { id: string; role: Role },
  attendeeNote: string | null
): Promise<BookingDetail> {
  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, attendeeId: true, status: true },
  });

  if (!existing) {
    throw new AppError(404, "Booking not found");
  }

  if (existing.attendeeId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(403, "You can only edit notes on your own bookings");
  }

  if (existing.status === "CANCELLED" || existing.status === "CHECKED_IN") {
    throw new AppError(
      400,
      "Cannot edit note on a cancelled or checked-in booking"
    );
  }

  return prisma.booking.update({
    where: { id: bookingId },
    data: { attendeeNote: attendeeNote || null },
    select: BOOKING_DETAIL_SELECT,
  });
}

export async function deletePendingBooking(
  bookingId: string,
  actor: { id: string; role: Role }
): Promise<void> {
  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, attendeeId: true, status: true, paymentStatus: true },
  });

  if (!existing) {
    throw new AppError(404, "Booking not found");
  }

  if (existing.attendeeId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(403, "You can only delete your own bookings");
  }

  if (existing.status !== "PENDING" || existing.paymentStatus !== "UNPAID") {
    throw new AppError(
      400,
      "Only unpaid pending bookings can be deleted. Cancel paid bookings instead."
    );
  }

  await prisma.booking.delete({ where: { id: bookingId } });
}

export async function transitionBookingStatus(
  bookingId: string,
  actor: { id: string; role: Role },
  nextStatus: "CONFIRMED" | "CHECKED_IN" | "CANCELLED"
): Promise<BookingDetail> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: BOOKING_DETAIL_SELECT,
    });

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    const isAttendeeOwner = booking.attendeeId === actor.id;
    const isOrganizerOrAdmin =
      booking.event.organizerId === actor.id || actor.role === "ADMIN";

    if (!isAttendeeOwner && !isOrganizerOrAdmin) {
      throw new AppError(
        403,
        "You do not have permission to update this booking"
      );
    }

    if (!isOrganizerOrAdmin) {
      if (nextStatus !== "CANCELLED") {
        throw new AppError(
          403,
          "Only the event organizer can confirm or check in tickets"
        );
      }
      if (booking.status !== "PENDING" && booking.status !== "PAID") {
        throw new AppError(
          400,
          `Cannot cancel a booking with status ${booking.status}`
        );
      }
      if (booking.event.startDate <= new Date()) {
        throw new AppError(
          400,
          "Bookings cannot be cancelled after the event has started"
        );
      }
    } else {
      const allowed = ORGANIZER_ALLOWED_TRANSITIONS[booking.status];
      if (!allowed.includes(nextStatus)) {
        throw new AppError(
          400,
          `Cannot change booking status from ${booking.status} to ${nextStatus}`
        );
      }
    }

    // Restore seats atomically whenever a paid/confirmed booking is cancelled.
    if (nextStatus === "CANCELLED" && booking.paymentStatus === "PAID") {
      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          availableSeats: { increment: booking.quantity },
        },
      });
    }

    return tx.booking.update({
      where: { id: bookingId },
      data: {
        status: nextStatus,
        ...(nextStatus === "CANCELLED" && booking.paymentStatus === "PAID"
          ? { paymentStatus: "REFUNDED" }
          : {}),
      },
      select: BOOKING_DETAIL_SELECT,
    });
  });
}
