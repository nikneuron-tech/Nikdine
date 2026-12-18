import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  const restaurantId = await ensureSeeded();
  const [bookings, waitlist, tables] = await Promise.all([
    prisma.booking.findMany({
      where: { restaurantId },
      include: { table: true },
      orderBy: { slotTime: "asc" },
    }),
    prisma.waitlistEntry.findMany({
      where: { restaurantId },
      orderBy: { position: "asc" },
    }),
    prisma.table.findMany({
      where: { restaurantId },
      orderBy: { number: "asc" },
    }),
  ]);
  return NextResponse.json({ bookings, waitlist, tables });
}

export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  if (body.kind === "WAITLIST") {
    const activeCount = await prisma.waitlistEntry.count({
      where: { restaurantId, status: "WAITING" },
    });
    const entry = await prisma.waitlistEntry.create({
      data: {
        restaurantId,
        guestName: body.guestName,
        guestPhone: body.guestPhone || "+919800000000",
        partySize: Number(body.partySize) || 2,
        position: activeCount + 1,
        estimatedWaitMin: (activeCount + 1) * 10,
        status: "WAITING",
      },
    });
    return NextResponse.json({ waitlistEntry: entry }, { status: 201 });
  }

  const partySize = Number(body.partySize) || 2;
  const candidateTable = await prisma.table.findFirst({
    where: {
      restaurantId,
      capacity: { gte: partySize },
      status: { not: "RESERVED" },
    },
    orderBy: { capacity: "asc" },
  });

  const booking = await prisma.booking.create({
    data: {
      restaurantId,
      tableId: candidateTable?.id ?? null,
      guestName: body.guestName,
      guestPhone: body.guestPhone || "+919800000000",
      partySize,
      slotTime: body.slotTime ? new Date(body.slotTime) : new Date(Date.now() + 3600_000 * 2),
      status: "CONFIRMED",
      depositCents: partySize >= 6 ? 50000 : 0,
      notes: body.notes || "",
      source: body.source || "WEB",
    },
    include: { table: true },
  });

  return NextResponse.json({ booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (body.kind === "WAITLIST") {
    const entry = await prisma.waitlistEntry.update({
      where: { id: body.id },
      data: { status: body.status },
    });
    return NextResponse.json({ waitlistEntry: entry });
  }

  const booking = await prisma.booking.update({
    where: { id: body.id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.partySize ? { partySize: Number(body.partySize) } : {}),
      ...(body.slotTime ? { slotTime: new Date(body.slotTime) } : {}),
    },
    include: { table: true },
  });

  return NextResponse.json({ booking });
}
