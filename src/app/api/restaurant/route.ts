import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  const updated = await prisma.restaurant.update({
    where: { id: restaurantId },
    data: {
      ...(body.name ? { name: body.name } : {}),
      ...(body.tagline ? { tagline: body.tagline } : {}),
      ...(body.address ? { address: body.address } : {}),
      ...(body.phone ? { phone: body.phone } : {}),
      ...(body.hoursJson ? { hoursJson: body.hoursJson } : {}),
    },
  });

  return NextResponse.json({ restaurant: updated });
}

