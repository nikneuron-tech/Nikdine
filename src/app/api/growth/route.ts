import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  if (body.kind === "FEEDBACK") {
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const routedTo = rating >= 4 ? "GOOGLE_REVIEW" : "PRIVATE_FEEDBACK";
    const sentiment = rating >= 4 ? "POSITIVE" : rating === 3 ? "NEUTRAL" : "NEGATIVE";
    const comment = String(body.comment || "");
    const tags: string[] = [];
    if (/slow|wait|delay|late/i.test(comment)) tags.push("slow weekend service");
    if (/cold|burnt|salty/i.test(comment)) tags.push("kitchen-temp");
    if (/great|love|amazing|best|fast/i.test(comment)) tags.push("food-quality");

    const feedback = await prisma.feedback.create({
      data: {
        restaurantId,
        guestName: body.guestName || "Guest",
        rating,
        sentiment,
        comment,
        routedTo,
        tags: tags.join(", "),
      },
    });
    return NextResponse.json({ feedback }, { status: 201 });
  }

  if (body.kind === "CAMPAIGN") {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400_000);
    const eligibleCount =
      body.type === "WIN_BACK"
        ? await prisma.guest.count({
            where: { restaurantId, optInMarketing: true, lastVisitAt: { lt: thirtyDaysAgo } },
          })
        : await prisma.guest.count({
            where: { restaurantId, optInMarketing: true },
          });

    const title = body.title || "Special Chef's Offer";
    const copyText =
      body.copyText ||
      `Hi {{name}}! We're celebrating ${title} at Nikdine Bistro. Show this WhatsApp message for 15% off your next table! Reply STOP to opt out.`;
    const socialPost =
      body.socialPost ||
      `🍽️ ${title} is live at Nikdine Bistro! Reserve your table in 10 seconds via WhatsApp. #NikdineBistro #BengaluruFood`;

    const campaign = await prisma.campaign.create({
      data: {
        restaurantId,
        title,
        type: body.type || "OFFER",
        status: body.sendNow ? "SENT" : "DRAFT",
        copyText,
        socialPost,
        audienceCount: eligibleCount,
        optInOnly: true,
      },
    });
    return NextResponse.json({ campaign }, { status: 201 });
  }

  if (body.kind === "EVENT") {
    const guestCount = Number(body.guestCount) || 20;
    const perGuest = body.packageName?.includes("Mocktail") ? 150000 : 120000;
    const totalCents = guestCount * perGuest;
    const depositCents = Math.round(totalCents * 0.25);

    const eventBooking = await prisma.eventBooking.create({
      data: {
        restaurantId,
        hostName: body.hostName,
        hostPhone: body.hostPhone || "+919800000000",
        eventType: body.eventType || "Private Party",
        packageName: body.packageName || "Chef's Grazing + Mocktail Bar",
        guestCount,
        eventDate: body.eventDate ? new Date(body.eventDate) : new Date(Date.now() + 7 * 86400_000),
        depositCents,
        totalCents,
        status: "CONFIRMED",
        notes: body.notes || "",
      },
    });
    return NextResponse.json({ eventBooking }, { status: 201 });
  }

  if (body.kind === "LOYALTY_STAMP") {
    const guest = await prisma.guest.update({
      where: { id: body.guestId },
      data: {
        stampsCount: { increment: 1 },
        loyaltyPoints: { increment: 100 },
        visitCount: { increment: 1 },
        lastVisitAt: new Date(),
      },
    });
    return NextResponse.json({ guest });
  }

  if (body.kind === "WEBHOOK") {
    const webhook = await prisma.webhookEndpoint.create({
      data: {
        restaurantId,
        url: body.url,
        events: body.events || "order.created,booking.confirmed",
        secret: `whsec_${Math.random().toString(36).slice(2, 12)}`,
        active: true,
      },
    });
    return NextResponse.json({ webhook }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();

  if (body.kind === "INTEGRATION") {
    const integration = await prisma.integrationConfig.update({
      where: { id: body.id },
      data: {
        enabled: Boolean(body.enabled),
        lastSyncAt: body.enabled ? new Date() : null,
      },
    });
    return NextResponse.json({ integration });
  }

  return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
}
