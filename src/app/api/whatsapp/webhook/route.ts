import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { runAiReceptionist } from "@/lib/ai-receptionist";

// Official WhatsApp Business Cloud API webhook verification
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || "nikdine-whatsapp-verify";

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ status: "WhatsApp Cloud API webhook ready" });
}

// Incoming WhatsApp Cloud API message handler
export async function POST(req: NextRequest) {
  const restaurantId = await ensureSeeded();
  const payload = await req.json();

  const entry = payload?.entry?.[0]?.changes?.[0]?.value;
  const msg = entry?.messages?.[0];
  const text =
    msg?.text?.body ??
    msg?.interactive?.button_reply?.title ??
    msg?.interactive?.list_reply?.title ??
    payload.message;

  const fromPhone = msg?.from ?? payload.from ?? "+919845011223";
  const fromName = entry?.contacts?.[0]?.profile?.name ?? payload.name ?? "WhatsApp Guest";

  if (!text) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const aiResult = await runAiReceptionist({
    restaurantId,
    message: text,
    channel: "WHATSAPP",
    guestName: fromName,
    guestPhone: fromPhone,
    conversationId: payload.conversationId,
  });

  return NextResponse.json({
    messaging_product: "whatsapp",
    to: fromPhone,
    type: "text",
    text: { body: aiResult.reply },
    meta: aiResult,
  });
}
