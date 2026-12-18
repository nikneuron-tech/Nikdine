import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  const restaurantId = await ensureSeeded();
  const [restaurant, menuItems, tables] = await Promise.all([
    prisma.restaurant.findUnique({ where: { id: restaurantId } }),
    prisma.menuItem.findMany({ where: { restaurantId, isAvailable: true } }),
    prisma.table.findMany({ where: { restaurantId }, orderBy: { number: "asc" } }),
  ]);

  return NextResponse.json({
    apiVersion: "v1",
    restaurant: {
      name: restaurant?.name,
      address: restaurant?.address,
      phone: restaurant?.phone,
      hours: restaurant ? JSON.parse(restaurant.hoursJson) : {},
    },
    availableTables: tables.filter((t) => t.status === "AVAILABLE").length,
    menuCount: menuItems.length,
    menu: menuItems.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      priceInr: m.priceCents / 100,
      dietaryTags: m.dietaryTags.split(",").filter(Boolean),
    })),
  });
}
