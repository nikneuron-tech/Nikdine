import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  const restaurantId = await ensureSeeded();

  const [
    restaurant,
    tables,
    menuItems,
    guests,
    bookings,
    orders,
    waitlist,
    conversations,
    faqs,
    feedbacks,
    campaigns,
    eventBookings,
    integrations,
    webhooks,
  ] = await Promise.all([
    prisma.restaurant.findUnique({ where: { id: restaurantId } }),
    prisma.table.findMany({ where: { restaurantId }, orderBy: { number: "asc" } }),
    prisma.menuItem.findMany({ where: { restaurantId }, orderBy: { category: "asc" } }),
    prisma.guest.findMany({ where: { restaurantId }, orderBy: { loyaltyPoints: "desc" } }),
    prisma.booking.findMany({
      where: { restaurantId },
      include: { table: true },
      orderBy: { slotTime: "asc" },
    }),
    prisma.order.findMany({
      where: { restaurantId },
      include: { table: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.waitlistEntry.findMany({ where: { restaurantId }, orderBy: { position: "asc" } }),
    prisma.conversation.findMany({ where: { restaurantId }, orderBy: { updatedAt: "desc" } }),
    prisma.faqEntry.findMany({ where: { restaurantId }, orderBy: { updatedAt: "desc" } }),
    prisma.feedback.findMany({ where: { restaurantId }, orderBy: { createdAt: "desc" } }),
    prisma.campaign.findMany({ where: { restaurantId }, orderBy: { createdAt: "desc" } }),
    prisma.eventBooking.findMany({ where: { restaurantId }, orderBy: { eventDate: "asc" } }),
    prisma.integrationConfig.findMany({ where: { restaurantId } }),
    prisma.webhookEndpoint.findMany({ where: { restaurantId }, orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({
    restaurant,
    tables,
    menuItems,
    guests,
    bookings,
    orders,
    waitlist,
    conversations,
    faqs,
    feedbacks,
    campaigns,
    eventBookings,
    integrations,
    webhooks,
  });
}
