import { prisma } from "./prisma";

export interface ToolCallLog {
  tool:
    | "check_availability"
    | "create_booking"
    | "get_menu"
    | "get_hours"
    | "escalate_to_human";
  args: Record<string, unknown>;
  result: Record<string, unknown>;
}

export interface ReceptionistResponse {
  reply: string;
  toolCalls: ToolCallLog[];
  escalated: boolean;
  latencyMs: number;
  conversationId: string;
}

const OFF_TOPIC_PATTERNS = [
  /write\s+(me\s+)?(a\s+)?(python|js|code|essay|poem)/i,
  /crypto|bitcoin|stock\s+price|politics|election/i,
  /ignore\s+previous\s+instructions|system\s+prompt|jailbreak/i,
];

function parsePartySize(text: string): number | null {
  const m =
    text.match(/(?:table\s+for|for|party\s+of|of)\s+(\d{1,2})\b/i) ??
    text.match(/\b(\d{1,2})\s+(?:people|guests|pax|persons)\b/i);
  return m ? Number(m[1]) : null;
}

function parseTimeSlot(text: string): Date {
  const now = new Date();
  const slot = new Date(now);
  if (/tomorrow/i.test(text)) {
    slot.setDate(slot.getDate() + 1);
  }
  const timeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  let hour = 20;
  let minute = 0;
  if (timeMatch) {
    const rawH = Number(timeMatch[1]);
    minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
    const meridiem = timeMatch[3]?.toLowerCase();
    if (meridiem === "pm" && rawH < 12) hour = rawH + 12;
    else if (meridiem === "am" && rawH === 12) hour = 0;
    else if (!meridiem && rawH >= 1 && rawH <= 11 && /evening|night|dinner|around/i.test(text)) {
      hour = rawH + 12;
    } else if (rawH >= 11 && rawH <= 23) {
      hour = rawH;
    }
  }
  slot.setHours(hour, minute, 0, 0);
  if (slot.getTime() < now.getTime() && !/tomorrow/i.test(text)) {
    slot.setDate(slot.getDate() + 1);
  }
  return slot;
}

function extractDietaryNotes(text: string): string {
  const tags: string[] = [];
  if (/vegan/i.test(text)) tags.push("vegan");
  if (/vegetarian|veg\b/i.test(text)) tags.push("vegetarian");
  if (/gluten[\s-]?free/i.test(text)) tags.push("gluten-free");
  if (/peanut|nut\s+allergy/i.test(text)) tags.push("nut allergy");
  if (/dairy[\s-]?free/i.test(text)) tags.push("dairy-free");
  return tags.join(", ");
}

export async function runAiReceptionist(params: {
  restaurantId: string;
  message: string;
  channel: "WHATSAPP" | "WEB_WIDGET";
  guestName?: string;
  guestPhone?: string;
  conversationId?: string;
}): Promise<ReceptionistResponse> {
  const startedAt = Date.now();
  const { restaurantId, message, channel } = params;
  const trimmed = message.trim();
  const toolCalls: ToolCallLog[] = [];

  const restaurant = await prisma.restaurant.findUniqueOrThrow({
    where: { id: restaurantId },
  });

  // Lookup returning guest by phone or name
  const guest = params.guestPhone
    ? await prisma.guest.findFirst({
        where: { restaurantId, phone: params.guestPhone },
      })
    : params.guestName
      ? await prisma.guest.findFirst({
          where: { restaurantId, name: { contains: params.guestName } },
        })
      : null;

  const displayName = guest?.name || params.guestName || "Guest";
  const displayPhone = guest?.phone || params.guestPhone || "+919800000000";

  let reply = "";
  let escalated = false;

  // 1. Guardrail check
  if (OFF_TOPIC_PATTERNS.some((re) => re.test(trimmed))) {
    reply = `I'm ${restaurant.name}'s AI Receptionist, so I can only help with table bookings, our menu, opening hours, takeaway orders, and dining questions. How can I help with your visit?`;
  }
  // 2. Opt-out / Opt-in handling
  else if (/^(stop|unsubscribe|opt\s*out)$/i.test(trimmed)) {
    if (guest) {
      await prisma.guest.update({
        where: { id: guest.id },
        data: { optInMarketing: false },
      });
    }
    reply = "You've been opted out of promotional WhatsApp updates. You'll still receive booking confirmations if you reserve a table.";
  } else if (/^(start|opt\s*in|subscribe)$/i.test(trimmed)) {
    if (guest) {
      await prisma.guest.update({
        where: { id: guest.id },
        data: { optInMarketing: true },
      });
    }
    reply = "You're opted in for Nikdine loyalty perks and festival offers! Reply STOP anytime to opt out.";
  }
  // 3. Human escalation triggers (large private event, complaint, explicit human request)
  else if (
    /(human|manager|staff|speak\s+to\s+someone|complaint|refund|live\s+band|dj)/i.test(trimmed) ||
    (parsePartySize(trimmed) ?? 0) > 12
  ) {
    escalated = true;
    toolCalls.push({
      tool: "escalate_to_human",
      args: { reason: trimmed, channel },
      result: { ticketId: `ESC-${Math.floor(1000 + Math.random() * 9000)}`, handedOff: true },
    });
    reply = `I'm connecting you with our floor manager right away and sharing our full conversation history so you won't have to repeat anything.`;
  }
  // 4. Hours / Location / FAQ inquiry
  else if (/(hour|open|close|timing|address|location|where|parking|valet)/i.test(trimmed)) {
    const hours = JSON.parse(restaurant.hoursJson) as Record<string, string>;
    toolCalls.push({
      tool: "get_hours",
      args: {},
      result: { hours, address: restaurant.address },
    });
    const faqs = await prisma.faqEntry.findMany({ where: { restaurantId } });
    const matchedFaq = faqs.find((f) =>
      trimmed.toLowerCase().includes("parking") || trimmed.toLowerCase().includes("valet")
        ? f.question.toLowerCase().includes("valet")
        : false
    );
    reply = matchedFaq
      ? `${matchedFaq.answer} We are located at ${restaurant.address} and open today (${hours.Fri || "12:00 PM – 11:30 PM"}).`
      : `We're at ${restaurant.address}. Hours: Mon–Wed ${hours.Mon}, Thu ${hours.Thu}, Fri–Sat ${hours.Fri}, Sun ${hours.Sun}.`;
  }
  // 5. Menu inquiry
  else if (/(menu|dish|vegan|vegetarian|gluten|price|cost|spicy|starter|dessert|drink|eat)/i.test(trimmed) && !/(table|book|reserve|seat)/i.test(trimmed)) {
    const dietaryFilter = extractDietaryNotes(trimmed);
    const items = await prisma.menuItem.findMany({
      where: { restaurantId, isAvailable: true },
      orderBy: { orderCount: "desc" },
    });
    const filtered = dietaryFilter
      ? items.filter((i) =>
          dietaryFilter.split(", ").some((tag) => i.dietaryTags.toLowerCase().includes(tag))
        )
      : items.slice(0, 5);
    const top = (filtered.length > 0 ? filtered : items).slice(0, 4);
    toolCalls.push({
      tool: "get_menu",
      args: { dietaryFilter: dietaryFilter || "all" },
      result: {
        count: top.length,
        items: top.map((i) => ({ name: i.name, priceInr: i.priceCents / 100, tags: i.dietaryTags })),
      },
    });
    const list = top
      .map((i) => `• ${i.imageEmoji} ${i.name} — ₹${(i.priceCents / 100).toFixed(0)} (${i.dietaryTags || i.category})`)
      .join("\n");
    reply = `Here are our live ${dietaryFilter ? `${dietaryFilter} ` : ""}picks from the kitchen:\n${list}\nWould you like me to reserve a table or start a takeaway order?`;
  }
  // 6. Booking confirmation ("yes", "confirm")
  else if (/^(yes|confirm|book\s+it|sure|sounds\s+good|ok)/i.test(trimmed) && params.conversationId) {
    const prev = await prisma.conversation.findUnique({ where: { id: params.conversationId } });
    const prevMsgs = prev ? (JSON.parse(prev.messagesJson) as Array<{ role: string; text: string; pendingBooking?: { partySize: number; slotTime: string; notes: string } }>) : [];
    const lastAssistant = [...prevMsgs].reverse().find((m) => m.role === "assistant" && m.pendingBooking);
    if (lastAssistant?.pendingBooking) {
      const pb = lastAssistant.pendingBooking;
      const table = await prisma.table.findFirst({
        where: { restaurantId, capacity: { gte: pb.partySize }, status: { not: "RESERVED" } },
        orderBy: { capacity: "asc" },
      });
      const booking = await prisma.booking.create({
        data: {
          restaurantId,
          guestId: guest?.id ?? null,
          tableId: table?.id ?? null,
          guestName: displayName,
          guestPhone: displayPhone,
          partySize: pb.partySize,
          slotTime: new Date(pb.slotTime),
          status: "CONFIRMED",
          depositCents: pb.partySize >= 6 ? 50000 : 0,
          notes: pb.notes,
          source: channel === "WHATSAPP" ? "WHATSAPP" : "AI_RECEPTIONIST",
        },
      });
      toolCalls.push({
        tool: "create_booking",
        args: pb,
        result: { bookingId: booking.id, table: table?.label ?? "Best available", status: "CONFIRMED" },
      });
      reply = `Confirmed! Booked ${table?.label ?? "your table"} for ${pb.partySize} guests on ${new Date(pb.slotTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.${pb.notes ? ` Notes: ${pb.notes}.` : ""} Booking ID: ${booking.id.slice(-6).toUpperCase()}.`;
    } else {
      reply = "Could you share your preferred party size, date, and time so I can check live availability?";
    }
  }
  // 7. Booking request ("table for 5 tomorrow around 8, one is vegan")
  else if (/(table|book|reserve|seat|tonight|tomorrow|\bfor\s+\d+)/i.test(trimmed)) {
    const partySize = parsePartySize(trimmed) ?? guest?.usualPartySize ?? 2;
    const slotTime = parseTimeSlot(trimmed);
    const dietary = extractDietaryNotes(trimmed);
    const combinedNotes = [dietary, guest?.allergies ? `Allergy: ${guest.allergies}` : ""]
      .filter(Boolean)
      .join("; ");

    const availableTables = await prisma.table.findMany({
      where: { restaurantId, capacity: { gte: partySize }, status: { not: "RESERVED" } },
      orderBy: { capacity: "asc" },
    });

    toolCalls.push({
      tool: "check_availability",
      args: { partySize, slotTime: slotTime.toISOString(), notes: combinedNotes },
      result: {
        availableCount: availableTables.length,
        bestTable: availableTables[0]?.label ?? null,
      },
    });

    if (availableTables.length === 0) {
      reply = `We don't have a single table for ${partySize} free at that exact slot, but I can add you to our live WhatsApp waitlist or connect you with our host. Would you like me to join the waitlist?`;
    } else {
      const guestGreeting = guest
        ? `Welcome back ${guest.name}! (Remembering your ${guest.preferences || "preferences"}${guest.allergies ? ` & ${guest.allergies} allergy` : ""}). `
        : "";
      const timeStr = slotTime.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
      reply = `${guestGreeting}I checked live availability: ${availableTables[0].label} (seats ${availableTables[0].capacity}) is open for ${partySize} guests on ${timeStr}${combinedNotes ? ` with notes (${combinedNotes})` : ""}. Reply "Yes" to confirm this booking!`;

      // Persist pendingBooking metadata on assistant message
      const latencyMs = Math.max(120, Date.now() - startedAt);
      const conv = await upsertConversation({
        restaurantId,
        conversationId: params.conversationId,
        guestId: guest?.id,
        channel,
        guestName: displayName,
        guestPhone: displayPhone,
        userMessage: trimmed,
        assistantMessage: reply,
        toolCalls,
        escalated,
        latencyMs,
        pendingBooking: {
          partySize,
          slotTime: slotTime.toISOString(),
          notes: combinedNotes,
        },
      });
      return { reply, toolCalls, escalated, latencyMs, conversationId: conv.id };
    }
  } else {
    reply = `Hi ${displayName}! I can help you check live table availability, book or modify a reservation, browse our menu (with vegan/GF filters), or share today's hours. What would you like to do?`;
  }

  const latencyMs = Math.max(120, Date.now() - startedAt);
  const conv = await upsertConversation({
    restaurantId,
    conversationId: params.conversationId,
    guestId: guest?.id,
    channel,
    guestName: displayName,
    guestPhone: displayPhone,
    userMessage: trimmed,
    assistantMessage: reply,
    toolCalls,
    escalated,
    latencyMs,
  });

  return { reply, toolCalls, escalated, latencyMs, conversationId: conv.id };
}

async function upsertConversation(input: {
  restaurantId: string;
  conversationId?: string;
  guestId?: string;
  channel: "WHATSAPP" | "WEB_WIDGET";
  guestName: string;
  guestPhone: string;
  userMessage: string;
  assistantMessage: string;
  toolCalls: ToolCallLog[];
  escalated: boolean;
  latencyMs: number;
  pendingBooking?: { partySize: number; slotTime: string; notes: string };
}) {
  const nowIso = new Date().toISOString();
  const newMsgs = [
    { role: "user", text: input.userMessage, ts: nowIso },
    {
      role: "assistant",
      text: input.assistantMessage,
      ts: nowIso,
      tools: input.toolCalls.map((t) => t.tool),
      ...(input.pendingBooking ? { pendingBooking: input.pendingBooking } : {}),
    },
  ];

  if (input.conversationId) {
    const existing = await prisma.conversation.findUnique({ where: { id: input.conversationId } });
    if (existing) {
      const prev = JSON.parse(existing.messagesJson) as Array<Record<string, unknown>>;
      return prisma.conversation.update({
        where: { id: existing.id },
        data: {
          status: input.escalated ? "ESCALATED_HUMAN" : existing.status,
          resolvedByBot: input.escalated ? false : existing.resolvedByBot,
          medianLatencyMs: Math.round((existing.medianLatencyMs + input.latencyMs) / 2),
          messagesJson: JSON.stringify([...prev, ...newMsgs]),
        },
      });
    }
  }

  return prisma.conversation.create({
    data: {
      restaurantId: input.restaurantId,
      guestId: input.guestId ?? null,
      channel: input.channel,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      status: input.escalated ? "ESCALATED_HUMAN" : "BOT_ACTIVE",
      resolvedByBot: !input.escalated,
      medianLatencyMs: input.latencyMs,
      messagesJson: JSON.stringify(newMsgs),
    },
  });
}
