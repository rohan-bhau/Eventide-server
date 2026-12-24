import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type {
  BookingIdParam,
  CreateCheckoutInput,
  EventBookingsParam,
  UpdateBookingNoteInput,
  UpdateBookingStatusInput,
} from "./booking.schema";
import {
  createCheckoutBooking,
  deletePendingBooking,
  getBookingById,
  listEventBookings,
  listMyBookings,
  transitionBookingStatus,
  updateBookingNote,
} from "./booking.service";

export async function createCheckoutController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const result = await createCheckoutBooking(
    { id: req.user.id, email: req.user.email },
    req.body as CreateCheckoutInput
  );

  return sendResponse(
    res,
    201,
    result.isFree
      ? "Free seats reserved successfully"
      : "Checkout session created",
    result
  );
}

export async function listMyBookingsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const bookings = await listMyBookings(req.user.id);
  return sendResponse(res, 200, "Bookings fetched successfully", { bookings });
}

export async function getBookingController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as BookingIdParam;
  const booking = await getBookingById(id, {
    id: req.user.id,
    role: req.user.role,
  });

  return sendResponse(res, 200, "Booking fetched successfully", { booking });
}

export async function listEventBookingsController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { eventId } = res.locals.params as EventBookingsParam;
  const bookings = await listEventBookings(eventId, {
    id: req.user.id,
    role: req.user.role,
  });

  return sendResponse(res, 200, "Event bookings fetched successfully", {
    bookings,
  });
}

export async function updateBookingNoteController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as BookingIdParam;
  const { attendeeNote } = req.body as UpdateBookingNoteInput;
  const booking = await updateBookingNote(
    id,
    { id: req.user.id, role: req.user.role },
    attendeeNote
  );

  return sendResponse(res, 200, "Booking note updated", { booking });
}

export async function updateBookingStatusController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as BookingIdParam;
  const { status } = req.body as UpdateBookingStatusInput;
  const booking = await transitionBookingStatus(
    id,
    { id: req.user.id, role: req.user.role },
    status
  );

  return sendResponse(res, 200, `Booking marked as ${booking.status}`, {
    booking,
  });
}

export async function deleteBookingController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.user) throw new AppError(401, "Authentication required");

  const { id } = res.locals.params as BookingIdParam;
  await deletePendingBooking(id, { id: req.user.id, role: req.user.role });

  return sendResponse(res, 200, "Pending booking deleted", null);
}
