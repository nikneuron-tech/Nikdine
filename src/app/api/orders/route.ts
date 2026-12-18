import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  const restaurantId = await ensureSeeded();
  const orders = await prisma.order.findMany({
    where: { restaurantId },
    include: { table: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  const items: Array<{ id?: string; name: string; qty: number; priceCents: number }> =
    Array.isArray(body.items) ? body.items : [];

  if (items.length === 0) {
    return NextResponse.json({ error: "Order must contain at least one item" }, { status: 400 });
  }

  const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.qty, 0);
  const paymentCode = Math.random().toString(36).slice(2, 8);

  const order = await prisma.order.create({
    data: {
      restaurantId,
      tableId: body.tableId || null,
      guestId: body.guestId || null,
      type: body.type || "DINE_IN_QR",
      status: "PENDING",
      paymentStatus: body.payNow ? "PAID" : "UNPAID",
      paymentLink: `https://pay.nikdine.app/ord-${paymentCode}`,
      totalCents,
      itemsJson: JSON.stringify(items),
      notes: body.notes || "",
    },
    include: { table: true },
  });

  // Update menu item order counts
  await Promise.all(
    items
      .filter((i) => i.id)
      .map((i) =>
        prisma.menuItem.updateMany({
          where: { id: i.id },
          data: { orderCount: { increment: i.qty } },
        })
      )
  );

  // If dine-in table, mark occupied
  if (body.tableId) {
    await prisma.table.update({
      where: { id: body.tableId },
      data: { status: "OCCUPIED" },
    });
  }

  return NextResponse.json({ order }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "Missing order id" }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id: body.id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.paymentStatus ? { paymentStatus: body.paymentStatus } : {}),
    },
    include: { table: true },
  });

  return NextResponse.json({ order: updated });
}
