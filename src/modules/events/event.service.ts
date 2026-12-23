import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import type { CreateEventInput } from "./event.schema";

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
