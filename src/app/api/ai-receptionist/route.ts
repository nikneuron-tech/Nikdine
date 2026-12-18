import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { runAiReceptionist } from "@/lib/ai-receptionist";

export async function GET() {
  const restaurantId = await ensureSeeded();
  const [conversations, faqs] = await Promise.all([
    prisma.conversation.findMany({
      where: { restaurantId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.faqEntry.findMany({
      where: { restaurantId },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  return NextResponse.json({ conversations, faqs });
}

export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const body = await req.json();

  if (body.kind === "FAQ") {
    const faq = await prisma.faqEntry.create({
      data: {
        restaurantId,
        category: body.category || "General",
        question: body.question,
        answer: body.answer,
      },
    });
    return NextResponse.json({ faq }, { status: 201 });
  }

  if (!body.message || typeof body.message !== "string") {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  const result = await runAiReceptionist({
    restaurantId,
    message: body.message,
    channel: body.channel === "WHATSAPP" ? "WHATSAPP" : "WEB_WIDGET",
    guestName: body.guestName,
    guestPhone: body.guestPhone,
    conversationId: body.conversationId,
  });

  return NextResponse.json(result);
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  if (body.kind === "FAQ") {
    const faq = await prisma.faqEntry.update({
      where: { id: body.id },
      data: { question: body.question, answer: body.answer },
    });
    return NextResponse.json({ faq });
  }

  const conversation = await prisma.conversation.update({
    where: { id: body.id },
    data: {
      status: body.status,
      ...(typeof body.resolvedByBot === "boolean" ? { resolvedByBot: body.resolvedByBot } : {}),
    },
  });
  return NextResponse.json({ conversation });
}
