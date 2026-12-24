import { z } from "zod";

export const createCheckoutSchema = z.strictObject({
  eventId: z.string().trim().min(1, "Event ID is required"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Select at least 1 seat")
    .max(10, "You can book up to 10 seats per order"),
  attendeeNote: z
    .string()
    .trim()
    .max(250, "Note cannot exceed 250 characters")
    .optional(),
});

export const bookingIdParamSchema = z.object({
  id: z.string().trim().min(1, "Booking ID is required"),
});

export const eventBookingsParamSchema = z.object({
  eventId: z.string().trim().min(1, "Event ID is required"),
});

export const updateBookingNoteSchema = z.strictObject({
  attendeeNote: z
    .string()
    .trim()
    .max(250, "Note cannot exceed 250 characters")
    .nullable(),
});

export const updateBookingStatusSchema = z.strictObject({
  status: z.enum(["CONFIRMED", "CHECKED_IN", "CANCELLED"]),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
export type BookingIdParam = z.infer<typeof bookingIdParamSchema>;
export type EventBookingsParam = z.infer<typeof eventBookingsParamSchema>;
export type UpdateBookingNoteInput = z.infer<typeof updateBookingNoteSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
