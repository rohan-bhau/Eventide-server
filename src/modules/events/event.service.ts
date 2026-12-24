import crypto from "node:crypto";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import type { PaginationMeta } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import type {
  CreateEventInput,
  ListEventsQuery,
  UpdateEventInput,
} from "./event.schema";

export const EVENT_WITH_ORGANIZER_SELECT = {
  id: true,
  title: true,
  slug: true,
  description: true,
  category: true,
  venue: true,
  city: true,
  startDate: true,
  endDate: true,
  ticketPrice: true,
  totalSeats: true,
  availableSeats: true,
  coverImage: true,
  status: true,
  organizerId: true,
  createdAt: true,
  updatedAt: true,
  organizer: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.EventSelect;

export type EventWithOrganizer = Prisma.EventGetPayload<{
  select: typeof EVENT_WITH_ORGANIZER_SELECT;
}>;

function generateUniqueSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "event"}-${suffix}`;
}

export async function createEvent(
  organizerId: string,
  input: CreateEventInput
): Promise<EventWithOrganizer> {
  const slug = generateUniqueSlug(input.title);

  return prisma.event.create({
    data: {
      title: input.title,
      slug,
      description: input.description,
      category: input.category,
      venue: input.venue,
      city: input.city,
      startDate: input.startDate,
      endDate: input.endDate,
      ticketPrice: input.ticketPrice,
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
      coverImage: input.coverImage ?? null,
      status: input.status,
      organizerId,
    },
    select: EVENT_WITH_ORGANIZER_SELECT,
  });
}

export async function listPublishedEvents(query: ListEventsQuery): Promise<{
  events: EventWithOrganizer[];
  meta: PaginationMeta;
}> {
  const where: Prisma.EventWhereInput = {
    status: "PUBLISHED",
  };

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { venue: { contains: query.q, mode: "insensitive" } },
      { city: { contains: query.q, mode: "insensitive" } },
    ];
  }

  if (query.category) {
    where.category = query.category;
  }

  if (query.city) {
    where.city = { contains: query.city, mode: "insensitive" };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  if (query.availableOnly === "true") {
    where.availableSeats = { gt: 0 };
  }

  const orderByMap: Record<
    ListEventsQuery["sort"],
    Prisma.EventOrderByWithRelationInput
  > = {
    date_asc: { startDate: "asc" },
    price_asc: { ticketPrice: "asc" },
    price_desc: { ticketPrice: "desc" },
    newest: { createdAt: "desc" },
  };

  const skip = (query.page - 1) * query.limit;

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: orderByMap[query.sort],
      skip,
      take: query.limit,
      select: EVENT_WITH_ORGANIZER_SELECT,
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getEventByIdOrSlug(
  idOrSlug: string
): Promise<EventWithOrganizer> {
  const event = await prisma.event.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    select: EVENT_WITH_ORGANIZER_SELECT,
  });

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
}

export async function listOrganizerEvents(
  organizerId: string
): Promise<EventWithOrganizer[]> {
  return prisma.event.findMany({
    where: { organizerId },
    orderBy: { createdAt: "desc" },
    select: EVENT_WITH_ORGANIZER_SELECT,
  });
}

export async function updateEvent(
  eventId: string,
  actor: { id: string; role: Role },
  input: UpdateEventInput
): Promise<EventWithOrganizer> {
  const existing = await prisma.event.findUnique({
    where: { id: eventId },
  });

  if (!existing) {
    throw new AppError(404, "Event not found");
  }

  if (existing.organizerId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(403, "You can only edit your own events");
  }

  const nextStartDate = input.startDate ?? existing.startDate;
  const nextEndDate = input.endDate ?? existing.endDate;
  if (nextEndDate <= nextStartDate) {
    throw new AppError(400, "End date must be after start date");
  }

  let nextAvailableSeats = existing.availableSeats;
  if (input.totalSeats !== undefined) {
    const bookedSeats = existing.totalSeats - existing.availableSeats;
    if (input.totalSeats < bookedSeats) {
      throw new AppError(
        400,
        `Total seats cannot be lower than already booked seats (${bookedSeats})`
      );
    }
    nextAvailableSeats = input.totalSeats - bookedSeats;
  }

  return prisma.event.update({
    where: { id: eventId },
    data: {
      ...input,
      availableSeats: nextAvailableSeats,
    },
    select: EVENT_WITH_ORGANIZER_SELECT,
  });
}

export async function deleteEvent(
  eventId: string,
  actor: { id: string; role: Role }
): Promise<void> {
  const existing = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, organizerId: true },
  });

  if (!existing) {
    throw new AppError(404, "Event not found");
  }

  if (existing.organizerId !== actor.id && actor.role !== "ADMIN") {
    throw new AppError(403, "You can only delete your own events");
  }

  const activeBookingsCount = await prisma.booking.count({
    where: {
      eventId,
      status: { in: ["PAID", "CONFIRMED", "CHECKED_IN"] },
    },
  });

  if (activeBookingsCount > 0) {
    throw new AppError(
      400,
      "Cannot delete an event with active paid bookings. Cancel those bookings first."
    );
  }

  await prisma.event.delete({
    where: { id: eventId },
  });
}
