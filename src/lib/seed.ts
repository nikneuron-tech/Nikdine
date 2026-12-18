import { prisma } from "./prisma";

let seedPromise: Promise<string> | null = null;

export async function ensureSeeded(): Promise<string> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const existing = await prisma.restaurant.findFirst();
    if (existing) return existing.id;

    const now = new Date();
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000);
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86400_000);
    const hoursFromNow = (h: number) => new Date(now.getTime() + h * 3600_000);

    const restaurant = await prisma.restaurant.create({
      data: {
        name: "Nikdine Bistro & Kitchen",
        slug: "nikdine-bistro",
        tagline: "Modern wood-fired plates, craft mocktails & effortless hospitality",
        address: "42 Indiranagar 100 Feet Rd, Bengaluru 560038",
        phone: "+91 80 4123 8890",
        hoursJson: JSON.stringify({
          Mon: "12:00 PM – 11:00 PM",
          Tue: "12:00 PM – 11:00 PM",
          Wed: "12:00 PM – 11:00 PM",
          Thu: "12:00 PM – 11:30 PM",
          Fri: "12:00 PM – 12:30 AM",
          Sat: "11:30 AM – 12:30 AM",
          Sun: "11:30 AM – 11:30 PM",
        }),
        whatsappPhoneId: "109283746500123",
        whatsappVerified: true,
        aiSystemPrompt:
          "You are Nikdine's warm, concise AI Receptionist. Never guess availability or prices—always call check_availability, get_menu, or get_hours. Confirm party size, date/time, and dietary notes before calling create_booking. Refuse off-topic or unsafe requests politely.",
      },
    });

    const rid = restaurant.id;

    const tablesData = [
      { number: 1, label: "Window Booth 1", capacity: 2, qrToken: "tbl-1-nikdine", status: "OCCUPIED", scansCount: 48 },
      { number: 2, label: "Window Booth 2", capacity: 2, qrToken: "tbl-2-nikdine", status: "AVAILABLE", scansCount: 39 },
      { number: 3, label: "Patio Table 3", capacity: 4, qrToken: "tbl-3-nikdine", status: "OCCUPIED", scansCount: 64 },
      { number: 4, label: "Center Lounge 4", capacity: 4, qrToken: "tbl-4-nikdine", status: "AVAILABLE", scansCount: 52 },
      { number: 5, label: "Chef Counter 5", capacity: 4, qrToken: "tbl-5-nikdine", status: "RESERVED", scansCount: 41 },
      { number: 6, label: "Garden Alcove 6", capacity: 6, qrToken: "tbl-6-nikdine", status: "AVAILABLE", scansCount: 29 },
      { number: 7, label: "Family Table 7", capacity: 6, qrToken: "tbl-7-nikdine", status: "OCCUPIED", scansCount: 37 },
      { number: 8, label: "Private PDR 8", capacity: 8, qrToken: "tbl-8-nikdine", status: "AVAILABLE", scansCount: 18 },
    ];

    const tables = await Promise.all(
      tablesData.map((t) => prisma.table.create({ data: { ...t, restaurantId: rid } }))
    );

    const menuData = [
      { name: "Truffle Wild Mushroom Flatbread", description: "Wood-fired sourdough, roasted cremini, caramelized onion, truffle oil", category: "Wood-Fired", priceCents: 64500, dietaryTags: "vegetarian,chef-special", imageEmoji: "🍕", viewCount: 340, orderCount: 142 },
      { name: "Smoked Avocado & Quinoa Bowl", description: "Charred avocado, crispy chickpeas, tahini-lemon drizzle, microgreens", category: "Vegan & Bowls", priceCents: 52500, dietaryTags: "vegan,gluten-free", imageEmoji: "🥗", viewCount: 290, orderCount: 118 },
      { name: "Crispy Lotus Stem & Chili Glaze", description: "Wok-tossed lotus root, toasted sesame, spring onion, honey-chili", category: "Starters", priceCents: 44500, dietaryTags: "vegan,spicy", imageEmoji: "🥢", viewCount: 410, orderCount: 185 },
      { name: "Burrata & Heirloom Tomato Tartine", description: "Creamy Pugliese burrata, basil pesto, balsamic pearls, sourdough", category: "Starters", priceCents: 59500, dietaryTags: "vegetarian", imageEmoji: "🧀", viewCount: 260, orderCount: 94 },
      { name: "Herb-Crusted Grilled Sea Bass", description: "Pan-seared fillet, saffron cauliflower mash, caper-lemon jus", category: "Mains", priceCents: 98500, dietaryTags: "gluten-free,chef-special", imageEmoji: "🐟", viewCount: 310, orderCount: 38 },
      { name: "Slow-Braised Jackfruit Rendang", description: "Coconut-lemongrass curry, fragrant jasmine rice, crispy shallots", category: "Vegan & Bowls", priceCents: 62500, dietaryTags: "vegan,gluten-free,spicy", imageEmoji: "🍛", viewCount: 225, orderCount: 88 },
      { name: "Peri-Peri Charred Chicken Skewers", description: "Free-range thighs, garlic toum, pickled turnip, warm pita", category: "Mains", priceCents: 69500, dietaryTags: "spicy", imageEmoji: "🍢", viewCount: 380, orderCount: 164 },
      { name: "Artisanal Matcha Tiramisu", description: "Ceremonial Uji matcha, mascarpone mousse, espresso-soaked savoiardi", category: "Desserts", priceCents: 42500, dietaryTags: "vegetarian", imageEmoji: "🍰", viewCount: 275, orderCount: 110 },
      { name: "Dark Chocolate & Olive Oil Torte", description: "70% single-origin cacao, flaky sea salt, raspberry coulis", category: "Desserts", priceCents: 44500, dietaryTags: "vegan,gluten-free", imageEmoji: "🍫", viewCount: 195, orderCount: 22 },
      { name: "Yuzu & Rosemary Fizz", description: "Cold-pressed Japanese yuzu, charred rosemary, sparkling tonic", category: "Beverages", priceCents: 26500, dietaryTags: "vegan,gluten-free", imageEmoji: "🍹", viewCount: 330, orderCount: 156 },
      { name: "Cold Brew Tonic Espresso", description: "18-hour single-estate cold brew layered over botanical tonic", category: "Beverages", priceCents: 24500, dietaryTags: "vegan,gluten-free", imageEmoji: "☕", viewCount: 210, orderCount: 89 },
    ];

    await Promise.all(
      menuData.map((m) => prisma.menuItem.create({ data: { ...m, restaurantId: rid } }))
    );

    const guests = await Promise.all([
      prisma.guest.create({
        data: {
          restaurantId: rid,
          name: "Aarav Mehta",
          phone: "+919845011223",
          email: "aarav.mehta@example.com",
          preferences: "Prefers Patio seating; sparkling water",
          allergies: "Peanut allergy",
          usualPartySize: 4,
          loyaltyPoints: 840,
          stampsCount: 7,
          referralCode: "NIK-AARAV7",
          optInMarketing: true,
          lastVisitAt: daysAgo(4),
          visitCount: 9,
          birthday: "1994-05-18",
        },
      }),
      prisma.guest.create({
        data: {
          restaurantId: rid,
          name: "Priya Nair",
          phone: "+919845099881",
          email: "priya.nair@example.com",
          preferences: "Strict vegan; loves spicy starters",
          allergies: "Dairy",
          usualPartySize: 2,
          loyaltyPoints: 520,
          stampsCount: 5,
          referralCode: "NIK-PRIYA5",
          optInMarketing: true,
          lastVisitAt: daysAgo(11),
          visitCount: 6,
          anniversary: "2021-12-22",
        },
      }),
      prisma.guest.create({
        data: {
          restaurantId: rid,
          name: "Rohan Kapoor",
          phone: "+919900122334",
          email: "rohan.k@example.com",
          preferences: "Window booth; decaf espresso after dinner",
          allergies: "",
          usualPartySize: 2,
          loyaltyPoints: 310,
          stampsCount: 3,
          referralCode: "NIK-ROHAN3",
          optInMarketing: true,
          lastVisitAt: daysAgo(38), // Win-back candidate (>30 days)
          visitCount: 4,
        },
      }),
      prisma.guest.create({
        data: {
          restaurantId: rid,
          name: "Sneha Reddy",
          phone: "+919880445566",
          email: "sneha.r@example.com",
          preferences: "Gluten-free mains",
          allergies: "Gluten",
          usualPartySize: 6,
          loyaltyPoints: 1120,
          stampsCount: 9,
          referralCode: "NIK-SNEHA9",
          optInMarketing: false,
          lastVisitAt: daysAgo(45), // >30 days but opted out
          visitCount: 12,
        },
      }),
      prisma.guest.create({
        data: {
          restaurantId: rid,
          name: "Vikram Joshi",
          phone: "+919739001122",
          email: "vikram.j@example.com",
          preferences: "Quiet corner for business lunches",
          allergies: "Shellfish",
          usualPartySize: 3,
          loyaltyPoints: 460,
          stampsCount: 4,
          referralCode: "NIK-VIKRAM4",
          optInMarketing: true,
          lastVisitAt: daysAgo(34), // Win-back candidate (>30 days)
          visitCount: 5,
        },
      }),
    ]);

    await prisma.booking.createMany({
      data: [
        {
          restaurantId: rid,
          guestId: guests[0].id,
          tableId: tables[2].id,
          guestName: guests[0].name,
          guestPhone: guests[0].phone,
          partySize: 4,
          slotTime: hoursFromNow(3),
          status: "CONFIRMED",
          depositCents: 0,
          notes: "Patio preferred, peanut allergy",
          source: "AI_RECEPTIONIST",
        },
        {
          restaurantId: rid,
          guestId: guests[1].id,
          tableId: tables[0].id,
          guestName: guests[1].name,
          guestPhone: guests[1].phone,
          partySize: 2,
          slotTime: hoursFromNow(5),
          status: "CONFIRMED",
          depositCents: 50000,
          notes: "Vegan menu requested",
          source: "WHATSAPP",
        },
        {
          restaurantId: rid,
          guestId: guests[2].id,
          tableId: tables[4].id,
          guestName: guests[2].name,
          guestPhone: guests[2].phone,
          partySize: 4,
          slotTime: daysAgo(1),
          status: "COMPLETED",
          depositCents: 0,
          notes: "",
          source: "WEB",
        },
        {
          restaurantId: rid,
          tableId: tables[5].id,
          guestName: "Karan Malhotra",
          guestPhone: "+919811223344",
          partySize: 6,
          slotTime: daysAgo(2),
          status: "NO_SHOW",
          depositCents: 0,
          notes: "Did not answer reminder",
          source: "WEB",
        },
      ],
    });

    await prisma.order.createMany({
      data: [
        {
          restaurantId: rid,
          tableId: tables[0].id,
          guestId: guests[0].id,
          type: "DINE_IN_QR",
          status: "PREPARING",
          paymentStatus: "PAID",
          paymentLink: "https://pay.nikdine.app/ord-101",
          totalCents: 135500,
          itemsJson: JSON.stringify([
            { name: "Truffle Wild Mushroom Flatbread", qty: 1, priceCents: 64500 },
            { name: "Crispy Lotus Stem & Chili Glaze", qty: 1, priceCents: 44500 },
            { name: "Yuzu & Rosemary Fizz", qty: 1, priceCents: 26500 },
          ]),
          notes: "Extra chili on the side",
        },
        {
          restaurantId: rid,
          tableId: tables[2].id,
          guestId: guests[1].id,
          type: "DINE_IN_QR",
          status: "SERVED",
          paymentStatus: "PAID",
          paymentLink: "https://pay.nikdine.app/ord-102",
          totalCents: 115000,
          itemsJson: JSON.stringify([
            { name: "Smoked Avocado & Quinoa Bowl", qty: 1, priceCents: 52500 },
            { name: "Slow-Braised Jackfruit Rendang", qty: 1, priceCents: 62500 },
          ]),
          notes: "Strict vegan",
        },
        {
          restaurantId: rid,
          type: "WHATSAPP",
          status: "READY",
          paymentStatus: "PAID",
          paymentLink: "https://pay.nikdine.app/ord-103",
          totalCents: 94000,
          itemsJson: JSON.stringify([
            { name: "Peri-Peri Charred Chicken Skewers", qty: 1, priceCents: 69500 },
            { name: "Cold Brew Tonic Espresso", qty: 1, priceCents: 24500 },
          ]),
          notes: "Takeaway pickup at 8:15 PM",
        },
      ],
    });

    await prisma.waitlistEntry.createMany({
      data: [
        { restaurantId: rid, guestName: "Meera Krishnan", guestPhone: "+919845776655", partySize: 4, position: 1, estimatedWaitMin: 12, status: "WAITING" },
        { restaurantId: rid, guestName: "Devansh Shah", guestPhone: "+919820334455", partySize: 2, position: 2, estimatedWaitMin: 20, status: "WAITING" },
      ],
    });

    await prisma.conversation.createMany({
      data: [
        {
          restaurantId: rid,
          guestId: guests[0].id,
          channel: "WHATSAPP",
          guestName: "Aarav Mehta",
          guestPhone: "+919845011223",
          status: "RESOLVED",
          resolvedByBot: true,
          medianLatencyMs: 380,
          messagesJson: JSON.stringify([
            { role: "user", text: "Hi, table for 4 tonight around 8pm? Prefer patio", ts: hoursAgo(3).toISOString() },
            { role: "assistant", text: "Welcome back Aarav! I checked live availability for 4 guests at 8:00 PM on our Patio (Table 3). I've noted your peanut allergy. Shall I confirm this booking?", ts: hoursAgo(3).toISOString(), tools: ["check_availability"] },
            { role: "user", text: "Yes please!", ts: hoursAgo(3).toISOString() },
            { role: "assistant", text: "Confirmed! Table 3 (Patio) for 4 at 8:00 PM. See you soon!", ts: hoursAgo(3).toISOString(), tools: ["create_booking"] },
          ]),
        },
        {
          restaurantId: rid,
          channel: "WEB_WIDGET",
          guestName: "Ananya Rao",
          guestPhone: "+919886112299",
          status: "ESCALATED_HUMAN",
          resolvedByBot: false,
          medianLatencyMs: 490,
          messagesJson: JSON.stringify([
            { role: "user", text: "Can we host a 45-person acoustic live band birthday party next Saturday?", ts: hoursAgo(1).toISOString() },
            { role: "assistant", text: "We'd love to host your celebration! Since this includes live music and 45 guests, I'm handing your request to our Events Manager with your full chat history.", ts: hoursAgo(1).toISOString(), tools: ["escalate_to_human"] },
          ]),
        },
      ],
    });

    await prisma.faqEntry.createMany({
      data: [
        { restaurantId: rid, category: "Parking & Access", question: "Do you have valet parking?", answer: "Yes, complimentary valet parking is available at the main 100 Feet Road entrance from 12 PM to midnight." },
        { restaurantId: rid, category: "Dietary", question: "Do you have vegan and gluten-free options?", answer: "Yes! Over 40% of our menu is vegan or gluten-free, prepared in dedicated pans upon request." },
        { restaurantId: rid, category: "Bookings", question: "What is your booking deposit policy?", answer: "Groups of 6+ or peak weekend slots require a refundable ₹500 deposit, adjusted against your final bill." },
      ],
    });

    await prisma.feedback.createMany({
      data: [
        { restaurantId: rid, guestId: guests[0].id, guestName: "Aarav Mehta", rating: 5, sentiment: "POSITIVE", comment: "Lotus stem and truffle flatbread were unreal. QR ordering was instant!", routedTo: "GOOGLE_REVIEW", tags: "food-quality,qr-speed" },
        { restaurantId: rid, guestId: guests[1].id, guestName: "Priya Nair", rating: 5, sentiment: "POSITIVE", comment: "Best vegan rendang in Indiranagar. AI receptionist remembered my dairy allergy.", routedTo: "GOOGLE_REVIEW", tags: "vegan,hospitality" },
        { restaurantId: rid, guestName: "Siddharth V.", rating: 2, sentiment: "NEGATIVE", comment: "Food was great but Saturday night starters took 40 minutes to arrive.", routedTo: "PRIVATE_FEEDBACK", tags: "slow weekend service" },
        { restaurantId: rid, guestName: "Neha G.", rating: 3, sentiment: "NEGATIVE", comment: "Weekend service was quite slow between mains and dessert.", routedTo: "PRIVATE_FEEDBACK", tags: "slow weekend service" },
      ],
    });

    await prisma.campaign.createMany({
      data: [
        {
          restaurantId: rid,
          title: "30-Day We Miss You — Complimentary Yuzu Fizz",
          type: "WIN_BACK",
          status: "SENT",
          copyText: "Hey {{name}}, it's been over 30 days since your last table at Nikdine! Show this WhatsApp message this week for a complimentary Yuzu & Rosemary Fizz.",
          socialPost: "Craving wood-fired sourdough & bold Asian-inspired plates? Come back to Nikdine Bistro this week!",
          audienceCount: 2,
          optInOnly: true,
        },
        {
          restaurantId: rid,
          title: "Winter Solstice Tasting Menu",
          type: "FESTIVAL",
          status: "DRAFT",
          copyText: "Celebrate the cozy season with our 5-course Winter Solstice Tasting Menu. Book via WhatsApp in 10 seconds!",
          socialPost: "✨ Cozy evenings, wood-fired warmth. Our Winter Solstice Tasting Menu drops this Friday at Nikdine Bistro. Link in bio to reserve.",
          audienceCount: 4,
          optInOnly: true,
        },
      ],
    });

    await prisma.eventBooking.create({
      data: {
        restaurantId: rid,
        hostName: "Aditi Verma",
        hostPhone: "+919845556677",
        eventType: "Birthday Celebration",
        packageName: "Chef's Wood-Fired Grazing + Mocktail Bar (25 pax)",
        guestCount: 25,
        eventDate: hoursFromNow(120),
        depositCents: 1000000,
        totalCents: 3750000,
        status: "CONFIRMED",
        notes: "Include 6 vegan platters",
      },
    });

    await prisma.integrationConfig.createMany({
      data: [
        { restaurantId: rid, provider: "WHATSAPP_CLOUD", enabled: true, configJson: JSON.stringify({ phoneNumberId: "109283746500123", businessVerified: true }), lastSyncAt: now },
        { restaurantId: rid, provider: "POS_PETPOOJA", enabled: true, configJson: JSON.stringify({ outletId: "PP-BLR-882", autoPushKot: true }), lastSyncAt: hoursAgo(1) },
        { restaurantId: rid, provider: "POS_URBANPIPER", enabled: false, configJson: JSON.stringify({}), lastSyncAt: null },
        { restaurantId: rid, provider: "GOOGLE_BUSINESS", enabled: true, configJson: JSON.stringify({ placeId: "ChIJNikdineBistro", autoRoute5Star: true }), lastSyncAt: hoursAgo(2) },
        { restaurantId: rid, provider: "INSTAGRAM", enabled: true, configJson: JSON.stringify({ handle: "@nikdine.bistro" }), lastSyncAt: hoursAgo(6) },
        { restaurantId: rid, provider: "ZOMATO", enabled: true, configJson: JSON.stringify({ storeId: "ZOM-44102", menuSync: true }), lastSyncAt: hoursAgo(1) },
        { restaurantId: rid, provider: "SWIGGY", enabled: true, configJson: JSON.stringify({ storeId: "SWG-99210", menuSync: true }), lastSyncAt: hoursAgo(1) },
      ],
    });

    await prisma.webhookEndpoint.create({
      data: {
        restaurantId: rid,
        url: "https://hooks.nikdine.app/v1/pos-sync",
        events: "order.created,booking.confirmed,feedback.negative",
        secret: "whsec_nikdine_demo_9f8e7d",
        active: true,
      },
    });

    return rid;
  })();

  return seedPromise;
}
