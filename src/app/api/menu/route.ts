import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const tableToken = req.nextUrl.searchParams.get("tableToken");

  if (tableToken) {
    await prisma.table.updateMany({
      where: { qrToken: tableToken, restaurantId },
      data: { scansCount: { increment: 1 } },
    });
  }

  const items = await prisma.menuItem.findMany({
    where: { restaurantId },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  // Support bulk menu-scan import (Phase 2 OCR/scan simulation)
  if (Array.isArray(body.scannedItems)) {
    const created = await Promise.all(
      body.scannedItems.map((item: {
        name: string;
        description?: string;
        category?: string;
        priceCents: number;
        dietaryTags?: string;
        imageEmoji?: string;
      }) =>
        prisma.menuItem.create({
          data: {
            restaurantId,
            name: item.name,
            description: item.description ?? "Imported from menu scan",
            category: item.category ?? "Specials",
            priceCents: item.priceCents,
            dietaryTags: item.dietaryTags ?? "",
            imageEmoji: item.imageEmoji ?? "🍽️",
          },
        })
      )
    );
    return NextResponse.json({ created, accuracyPercent: 94.6 }, { status: 201 });
  }

  const item = await prisma.menuItem.create({
    data: {
      restaurantId,
      name: body.name,
      description: body.description ?? "",
      category: body.category ?? "Mains",
      priceCents: Number(body.priceCents) || 45000,
      dietaryTags: body.dietaryTags ?? "",
      imageEmoji: body.imageEmoji ?? "🍽️",
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "Missing menu item id" }, { status: 400 });
  }

  const updated = await prisma.menuItem.update({
    where: { id: body.id },
    data: {
      ...(typeof body.isAvailable === "boolean" ? { isAvailable: body.isAvailable } : {}),
      ...(body.incrementView ? { viewCount: { increment: 1 } } : {}),
    },
  });

  return NextResponse.json({ item: updated });
}
