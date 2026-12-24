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

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
