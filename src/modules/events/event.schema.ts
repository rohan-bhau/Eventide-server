import { z } from "zod";

export const EVENT_CATEGORIES = [
  "CONFERENCE",
  "WORKSHOP",
  "CONCERT",
  "SPORTS",
  "MEETUP",
  "EXHIBITION",
] as const;

export const createEventSchema = z
  .strictObject({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120, "Title cannot exceed 120 characters"),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters")
      .max(5000, "Description cannot exceed 5000 characters"),
    category: z.enum(EVENT_CATEGORIES),
    venue: z
      .string()
      .trim()
      .min(2, "Venue is required")
      .max(160, "Venue cannot exceed 160 characters"),
    city: z
      .string()
      .trim()
      .min(2, "City is required")
      .max(80, "City cannot exceed 80 characters"),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    ticketPrice: z
      .number()
      .int("Ticket price must be an integer in cents")
      .min(0, "Ticket price cannot be negative")
      .max(10_000_000, "Ticket price is too high"),
    totalSeats: z
      .number()
      .int("Total seats must be a whole number")
      .min(1, "Event must have at least 1 seat")
      .max(100_000, "Total seats cannot exceed 100,000"),
    coverImage: z.url("Cover image must be a valid URL").nullable().optional(),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
