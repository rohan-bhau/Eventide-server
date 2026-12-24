import { prisma } from "../../config/prisma";

export async function getAttendeeStats(userId: string) {
  const now = new Date();

  const [totalBookings, upcomingEvents, paidAgg] = await Promise.all([
    prisma.booking.count({
      where: { attendeeId: userId, status: { not: "CANCELLED" } },
    }),
    prisma.booking.count({
      where: {
        attendeeId: userId,
        status: { in: ["PAID", "CONFIRMED"] },
        event: { startDate: { gt: now } },
      },
    }),
    prisma.booking.aggregate({
      where: { attendeeId: userId, paymentStatus: "PAID" },
      _sum: { totalAmount: true, quantity: true },
    }),
  ]);

  return {
    totalBookings,
    upcomingEvents,
    totalSeatsBooked: paidAgg._sum.quantity ?? 0,
    totalSpent: paidAgg._sum.totalAmount ?? 0,
  };
}

export async function getOrganizerStats(organizerId: string) {
  const [totalEvents, publishedEvents, paidAgg, organizerEvents] =
    await Promise.all([
      prisma.event.count({ where: { organizerId } }),
      prisma.event.count({ where: { organizerId, status: "PUBLISHED" } }),
      prisma.booking.aggregate({
        where: {
          paymentStatus: "PAID",
          event: { organizerId },
        },
        _sum: { totalAmount: true, quantity: true },
      }),
      prisma.event.findMany({
        where: { organizerId },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          totalSeats: true,
          availableSeats: true,
          bookings: {
            where: { paymentStatus: "PAID" },
            select: { totalAmount: true, quantity: true },
          },
        },
      }),
    ]);

  const revenueByEvent = organizerEvents.map((event) => {
    const revenueCents = event.bookings.reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );
    const ticketsSold = event.bookings.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    return {
      label:
        event.title.length > 22
          ? `${event.title.slice(0, 22)}...`
          : event.title,
      revenueDollars: Number((revenueCents / 100).toFixed(2)),
      ticketsSold,
    };
  });

  return {
    totalEvents,
    publishedEvents,
    ticketsSold: paidAgg._sum.quantity ?? 0,
    totalRevenue: paidAgg._sum.totalAmount ?? 0,
    revenueByEvent,
  };
}

export async function getAdminStats() {
  const [totalUsers, blockedUsers, totalEvents, paidAgg, paidBookings] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isBlocked: true } }),
      prisma.event.count(),
      prisma.booking.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { totalAmount: true, quantity: true },
        _count: { id: true },
      }),
      prisma.booking.findMany({
        where: { paymentStatus: "PAID" },
        select: { totalAmount: true, paidAt: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
  });

  const monthlyMap = new Map<
    string,
    { label: string; revenueCents: number; bookings: number }
  >();

  // Initialize last 6 months so chart always has a clean time axis.
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, {
      label: monthFormatter.format(d),
      revenueCents: 0,
      bookings: 0,
    });
  }

  for (const booking of paidBookings) {
    const date = booking.paidAt ?? booking.createdAt;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.revenueCents += booking.totalAmount;
      bucket.bookings += 1;
    }
  }

  const monthlyRevenue = Array.from(monthlyMap.values()).map((bucket) => ({
    label: bucket.label,
    revenueDollars: Number((bucket.revenueCents / 100).toFixed(2)),
    bookings: bucket.bookings,
  }));

  return {
    totalUsers,
    blockedUsers,
    totalEvents,
    paidBookings: paidAgg._count.id,
    ticketsSold: paidAgg._sum.quantity ?? 0,
    totalRevenue: paidAgg._sum.totalAmount ?? 0,
    monthlyRevenue,
  };
}
