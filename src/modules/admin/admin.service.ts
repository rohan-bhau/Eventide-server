import type { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import type { PaginationMeta } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { SAFE_USER_SELECT, type SafeUser } from "../auth/auth.service";
import {
  EVENT_WITH_ORGANIZER_SELECT,
  type EventWithOrganizer,
} from "../events/event.service";
import type {
  ListAdminEventsQuery,
  ListAdminPaymentsQuery,
  ListAdminUsersQuery,
} from "./admin.schema";

export async function listAdminUsers(query: ListAdminUsersQuery): Promise<{
  users: Array<
    SafeUser & { _count: { organizedEvents: number; bookings: number } }
  >;
  meta: PaginationMeta;
}> {
  const where: Prisma.UserWhereInput = {};

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }

  if (query.role) {
    where.role = query.role;
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
      select: {
        ...SAFE_USER_SELECT,
        _count: {
          select: {
            organizedEvents: true,
            bookings: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function updateUserRole(
  targetUserId: string,
  adminId: string,
  role: Role
): Promise<SafeUser> {
  if (targetUserId === adminId) {
    throw new AppError(400, "You cannot change your own admin role");
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "User not found");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: SAFE_USER_SELECT,
  });
}

export async function updateUserBlockStatus(
  targetUserId: string,
  adminId: string,
  isBlocked: boolean
): Promise<SafeUser> {
  if (targetUserId === adminId) {
    throw new AppError(400, "You cannot block your own admin account");
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "User not found");
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { isBlocked },
    select: SAFE_USER_SELECT,
  });
}

export async function listAdminPayments(query: ListAdminPaymentsQuery) {
  const where: Prisma.BookingWhereInput = {};
  if (query.paymentStatus) {
    where.paymentStatus = query.paymentStatus;
  }

  const skip = (query.page - 1) * query.limit;

  const [payments, total, paidAggregate] = await Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
      select: {
        id: true,
        ticketCode: true,
        quantity: true,
        totalAmount: true,
        status: true,
        paymentStatus: true,
        paidAt: true,
        createdAt: true,
        attendee: {
          select: { id: true, name: true, email: true },
        },
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            organizer: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.booking.count({ where }),
    prisma.booking.aggregate({
      where: { paymentStatus: "PAID" },
      _sum: { totalAmount: true },
      _count: { id: true },
    }),
  ]);

  return {
    payments,
    summary: {
      totalConfirmedRevenue: paidAggregate._sum.totalAmount ?? 0,
      paidBookingsCount: paidAggregate._count.id,
    },
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listAdminEvents(query: ListAdminEventsQuery): Promise<{
  events: EventWithOrganizer[];
  meta: PaginationMeta;
}> {
  const where: Prisma.EventWhereInput = {};

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { city: { contains: query.q, mode: "insensitive" } },
      { organizer: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: { createdAt: "desc" },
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
