import { z } from "zod";

export const EVENT_CATEGORIES = [
  "CONFERENCE",
  "WORKSHOP",
  "CONCERT",
  "SPORTS",
  "MEETUP",
  "EXHIBITION",
] as const;

export const EVENT_SORT_OPTIONS = [
  "date_asc",
  "price_asc",
  "price_desc",
  "newest",
] as const;

function emptyToUndefined(value: unknown): unknown {
  return value === "" ? undefined : value;
}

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

export const listEventsQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  category: z.preprocess(emptyToUndefined, z.enum(EVENT_CATEGORIES).optional()),
  city: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  minPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).optional()
  ),
  maxPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).optional()
  ),
  availableOnly: z.preprocess(
    emptyToUndefined,
    z.enum(["true", "false"]).optional()
  ),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(EVENT_SORT_OPTIONS).default("date_asc")
  ),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(24).default(9)
  ),
});

export const updateEventSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title cannot exceed 120 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(5000, "Description cannot exceed 5000 characters")
    .optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  venue: z
    .string()
    .trim()
    .min(2, "Venue is required")
    .max(160, "Venue cannot exceed 160 characters")
    .optional(),
  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(80, "City cannot exceed 80 characters")
    .optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  ticketPrice: z
    .number()
    .int("Ticket price must be an integer in cents")
    .min(0, "Ticket price cannot be negative")
    .max(10_000_000, "Ticket price is too high")
    .optional(),
  totalSeats: z
    .number()
    .int("Total seats must be a whole number")
    .min(1, "Event must have at least 1 seat")
    .max(100_000, "Total seats cannot exceed 100,000")
    .optional(),
  coverImage: z.url("Cover image must be a valid URL").nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]).optional(),
});

export const eventIdParamSchema = z.object({
  id: z.string().trim().min(1, "Event identifier is required"),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type EventIdParam = z.infer<typeof eventIdParamSchema>;
