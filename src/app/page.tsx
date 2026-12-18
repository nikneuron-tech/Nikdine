"use client";

import React, { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowRight,
  Award,
  Bell,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  Clock,
  Crown,
  Home,
  LayoutList,
  MapPin,
  MessageCircle,
  Phone,
  Plug,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import type { OverviewData } from "@/types/nikdine";
import QrMenuSection from "@/components/QrMenuModal";
import AiReceptionistPanel from "@/components/AiReceptionistPanel";
import GrowthAnalyticsPanel from "@/components/GrowthAnalyticsPanel";
import SiteManagerAndPricing from "@/components/SiteManagerAndPricing";

type TabId =
  | "HOME"
  | "QR_MENU"
  | "BOOKINGS"
  | "AI_RECEPTIONIST"
  | "GROWTH"
  | "INTEGRATIONS"
  | "SITE_PLANS";

export default function HomePage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [tab, setTab] = useState<TabId>("HOME");
  const [lang, setLang] = useState<"EN" | "HI">("EN");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [miniQr, setMiniQr] = useState("");

  // Booking & Waitlist forms
  const [bName, setBName] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bSize, setBSize] = useState(4);
  const [bNotes, setBNotes] = useState("");

  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wSize, setWSize] = useState(2);

  // Floating Website Chat Widget
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetInput, setWidgetInput] = useState("");
  const [widgetMsgs, setWidgetMsgs] = useState<Array<{ role: string; text: string }>>([
    {
      role: "assistant",
      text: "Welcome to Nikdine Bistro & Kitchen! Ask me to book a table, check vegan dishes, or view today's hours.",
    },
  ]);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/overview");
      const json = (await res.json()) as OverviewData;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (!data?.tables?.[0]) return;
    const url = `${typeof window !== "undefined" ? window.location.origin : "https://nikdine.app"}/?table=${data.tables[0].qrToken}`;
    QRCode.toDataURL(url, {
      width: 110,
      margin: 1,
      color: { dark: "#16110a", light: "#fff8eb" },
    })
      .then(setMiniQr)
      .catch(() => { });
  }, [data]);

  async function createBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bName.trim()) return;
    await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: bName, guestPhone: bPhone, partySize: bSize, notes: bNotes }),
    });
    setBName("");
    setBPhone("");
    setBNotes("");
    fetchOverview();
  }

  async function updateBookingStatus(id: string, status: string) {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetchOverview();
  }

  async function joinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    if (!wName.trim()) return;
    await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "WAITLIST",
        guestName: wName,
        guestPhone: wPhone,
        partySize: wSize,
      }),
    });
    setWName("");
    setWPhone("");
    fetchOverview();
  }

  async function seatWaitlist(id: string) {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "WAITLIST", id, status: "SEATED" }),
    });
    fetchOverview();
  }

  async function advanceOrderStatus(id: string, status: string) {
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetchOverview();
  }

  async function sendWidgetMessage(e: React.FormEvent) {
    e.preventDefault();
    const msg = widgetInput.trim();
    if (!msg) return;
    setWidgetInput("");
    setWidgetMsgs((m) => [...m, { role: "user", text: msg }]);
    const res = await fetch("/api/ai-receptionist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, channel: "WEB_WIDGET" }),
    });
    const json = await res.json();
    setWidgetMsgs((m) => [...m, { role: "assistant", text: json.reply }]);
    fetchOverview();
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090807]">
        <div className="flex items-center gap-3 text-sm text-[#e4b566] font-medium">
          <ChefHat className="w-6 h-6 animate-pulse" />
          Preparing Nikdine Bistro & Kitchen...
        </div>
      </div>
    );
  }

  const waitingQueue = data.waitlist.filter((w) => w.status === "WAITING");
  const escalatedCount = data.conversations.filter((c) => c.status === "ESCALATED_HUMAN").length;
  const searchMatches = searchQuery.trim()
    ? data.menuItems.filter((m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.dietaryTags.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : [];

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "HOME", label: lang === "HI" ? "होम" : "Home", icon: <Home className="w-4 h-4" /> },
    { id: "QR_MENU", label: lang === "HI" ? "मेनू और QR" : "Menu & QR Order", icon: <Utensils className="w-4 h-4" /> },
    { id: "BOOKINGS", label: lang === "HI" ? "कतार और बुकिंग" : "Queue & Booking", icon: <CalendarClock className="w-4 h-4" /> },
    { id: "AI_RECEPTIONIST", label: lang === "HI" ? "AI और व्हाट्सएप" : "AI & WhatsApp", icon: <Bot className="w-4 h-4" /> },
    { id: "GROWTH", label: lang === "HI" ? "लॉयल्टी और ग्रोथ" : "Loyalty & Growth", icon: <TrendingUp className="w-4 h-4" /> },
    { id: "SITE_PLANS", label: lang === "HI" ? "साइट और प्लान" : "Site, Map & Plans", icon: <Crown className="w-4 h-4" /> },
    { id: "INTEGRATIONS", label: lang === "HI" ? "इंटीग्रेशन" : "Integrations & API", icon: <Plug className="w-4 h-4" /> },
  ];

  const categoriesPreview = [
    { title: "Starters", emoji: "🥢", count: data.menuItems.filter((m) => m.category === "Starters").length },
    { title: "Mains", emoji: "🐟", count: data.menuItems.filter((m) => m.category === "Mains").length },
    { title: "Wood-Fired", emoji: "🍕", count: data.menuItems.filter((m) => m.category === "Wood-Fired").length },
    { title: "Desserts", emoji: "🍰", count: data.menuItems.filter((m) => m.category === "Desserts").length },
  ];

  return (
    <div className="min-h-screen flex bg-[#090807] text-[#f5efe6]">
      {/* Left Luxury Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[#e4b566]/15 bg-[#0c0a08] p-5">
        <div>
          <div className="flex flex-col items-center text-center pb-6 border-b border-[#e4b566]/12">
            <div className="w-12 h-12 rounded-2xl bg-[#e4b566]/10 border border-[#e4b566]/35 flex items-center justify-center text-[#f3cd82] mb-2.5">
              <ChefHat className="w-6 h-6" />
            </div>
            <div className="text-2xl font-serif font-bold tracking-wide text-[#f3cd82]">
              Nikdine
            </div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#8e8270]">
              Bistro & Kitchen
            </div>
          </div>

          <nav className="mt-6 space-y-1.5">
            {navItems.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${tab === n.id
                    ? "gold-btn"
                    : "text-[#bfb3a2] hover:bg-[#1a1510] hover:text-[#f5efe6]"
                  }`}
              >
                {n.icon}
                {n.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom Ambiance Promo Card */}
        <div className="gold-card rounded-2xl p-4 text-center mt-6">
          <Crown className="w-5 h-5 text-[#f3cd82] mx-auto mb-2" />
          <div className="text-sm font-serif font-semibold text-[#f3cd82]">
            Premium Dining Experience
          </div>
          <p className="text-[11px] text-[#8e8270] mt-1">Good Food, Good Mood.</p>
          <div className="mt-3 pt-3 border-t border-[#e4b566]/15 flex items-center justify-center gap-2 text-[11px] text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            WhatsApp Cloud Active
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0c0a08]/90 backdrop-blur-md border-b border-[#e4b566]/15 px-4 sm:px-7 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <ChefHat className="w-6 h-6 text-[#f3cd82]" />
              <span className="font-serif font-bold text-lg text-[#f3cd82]">Nikdine</span>
            </div>

            {/* Dish Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8e8270] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for dishes (e.g. vegan, truffle, matcha)..."
                className="w-full rounded-full bg-[#15120e] border border-[#e4b566]/20 pl-10 pr-4 py-2 text-xs text-[#f5efe6] placeholder:text-[#7c7060] focus:outline-none focus:border-[#e4b566]/50"
              />
              {searchMatches.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#14110e] border border-[#e4b566]/30 shadow-2xl p-2 z-50 max-h-60 overflow-y-auto">
                  {searchMatches.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSearchQuery("");
                        setTab("QR_MENU");
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#1e1913] text-left text-xs cursor-pointer"
                    >
                      <span>
                        {m.imageEmoji} <span className="text-[#f5efe6] font-medium">{m.name}</span>
                      </span>
                      <span className="text-[#f3cd82] font-semibold">
                        ₹{(m.priceCents / 100).toFixed(0)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLang(lang === "EN" ? "HI" : "EN")}
                className="px-3 py-1.5 rounded-full bg-[#15120e] border border-[#e4b566]/25 text-xs font-semibold text-[#f3cd82] hover:border-[#e4b566]/55 cursor-pointer"
                title="Switch English / Hindi"
              >
                {lang === "EN" ? "EN / हिंदी" : "हिंदी / EN"}
              </button>
              <button
                onClick={() => setTab("AI_RECEPTIONIST")}
                className="relative p-2 rounded-full bg-[#15120e] border border-[#e4b566]/20 text-[#f3cd82] hover:border-[#e4b566]/50 cursor-pointer"
                title="AI & Escalation Alerts"
              >
                <Bell className="w-4 h-4" />
                {escalatedCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {escalatedCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#15120e] border border-[#e4b566]/25 text-xs">
                <span className="w-6 h-6 rounded-full gold-btn flex items-center justify-center text-xs font-bold">
                  N
                </span>
                <span className="text-[#f5efe6] font-medium">Nik</span>
              </div>
            </div>
          </div>

          {/* Mobile Nav */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto pt-3 pb-1">
            {navItems.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${tab === n.id ? "gold-btn" : "bg-[#15120e] text-[#bfb3a2]"
                  }`}
              >
                {n.icon}
                {n.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main View Area */}
        <main className="flex-1 p-4 sm:p-7 space-y-6 max-w-7xl w-full mx-auto">
          {tab === "HOME" && (
            <div className="space-y-6">
              {/* Hero + Live Queue */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <div className="xl:col-span-2 relative rounded-3xl overflow-hidden border border-[#e4b566]/25 min-h-[290px] flex items-center p-7 sm:p-9">
                  <img
                    src="/images/hero-bistro.jpg"
                    alt="Nikdine Bistro interior"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#090807]/95 via-[#090807]/80 to-[#090807]/45" />
                  <div className="relative z-10 max-w-xl">
                    <div className="text-[#f3cd82] italic font-serif text-lg">
                      {lang === "HI" ? "स्वागत है" : "Welcome to"}
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#f5efe6] mt-1 tracking-tight">
                      {data.restaurant.name}
                    </h1>
                    <p className="text-sm text-[#cfc4b4] mt-2">
                      {lang === "HI"
                        ? "स्वाद, माहौल और तकनीक का बेहतरीन संगम"
                        : data.restaurant.tagline}
                    </p>

                    <div className="flex flex-wrap items-center gap-5 mt-5 text-xs text-[#e5dac9]">
                      <span className="flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-[#f3cd82]" /> Delicious Food
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-[#f3cd82]" /> Quick Order via QR
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-[#f3cd82]" /> AI Concierge
                      </span>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={() => setTab("QR_MENU")}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full gold-btn text-sm cursor-pointer"
                      >
                        Explore Menu <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setTab("AI_RECEPTIONIST")}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#15120e]/85 border border-[#e4b566]/40 text-[#f3cd82] text-sm font-medium hover:bg-[#1f1a14] transition cursor-pointer"
                      >
                        <Bot className="w-4 h-4" /> Talk to AI Receptionist
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Queue Card */}
                <div className="gold-card rounded-3xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-[#f5efe6]">
                        <Users className="w-4 h-4 text-[#f3cd82]" /> Live Queue
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
                        Live
                      </span>
                    </div>
                    <div className="mt-5 flex items-end justify-between">
                      <div>
                        <div className="text-xs text-[#8e8270]">Now Serving</div>
                        <div className="text-4xl font-bold text-[#f3cd82] mt-1">
                          A{10 + waitingQueue.length}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[#8e8270]">Next</div>
                        <div className="text-2xl font-semibold text-[#f5efe6] mt-1">
                          A{11 + waitingQueue.length}
                        </div>
                      </div>
                    </div>
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs text-[#bfb3a2] mb-2">
                        <span>{waitingQueue.length} Parties in Queue</span>
                        <span>~{Math.max(8, waitingQueue.length * 10)}m wait</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#1e1913] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#f3cd82] to-[#c9923e]"
                          style={{ width: `${Math.min(100, Math.max(20, waitingQueue.length * 25))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setTab("BOOKINGS")}
                    className="mt-5 w-full py-2.5 rounded-xl bg-[#1a1510] border border-[#e4b566]/30 text-[#f3cd82] text-xs font-semibold hover:bg-[#241d15] transition cursor-pointer"
                  >
                    View Full Queue →
                  </button>
                </div>
              </div>

              {/* 4 Luxury Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="gold-card rounded-2xl p-5 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#f5efe6] text-base">Scan & Order</h3>
                    <p className="text-xs text-[#a89b88] mt-1">
                      Scan the QR code on your table
                    </p>
                    <button
                      onClick={() => setTab("QR_MENU")}
                      className="mt-3 px-3.5 py-1.5 rounded-full gold-btn text-xs cursor-pointer"
                    >
                      View QR Menu →
                    </button>
                  </div>
                  {miniQr && (
                    <img
                      src={miniQr}
                      alt="Quick QR"
                      className="w-16 h-16 rounded-xl border border-[#e4b566]/30 shrink-0"
                    />
                  )}
                </div>

                <div className="gold-card rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-[#f3cd82]" />
                      <h3 className="font-semibold text-[#f5efe6] text-base">WhatsApp & AI</h3>
                    </div>
                    <p className="text-xs text-[#a89b88] mt-1.5">
                      24/7 bookings, dietary Q&A & takeaway
                    </p>
                  </div>
                  <button
                    onClick={() => setTab("AI_RECEPTIONIST")}
                    className="mt-3 self-start px-3.5 py-1.5 rounded-full gold-btn text-xs cursor-pointer"
                  >
                    Open Simulator →
                  </button>
                </div>

                <div className="gold-card rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CalendarClock className="w-5 h-5 text-[#f3cd82]" />
                      <h3 className="font-semibold text-[#f5efe6] text-base">Table Booking</h3>
                    </div>
                    <p className="text-xs text-[#a89b88] mt-1.5">
                      Reserve your table in seconds ({data.bookings.length} active)
                    </p>
                  </div>
                  <button
                    onClick={() => setTab("BOOKINGS")}
                    className="mt-3 self-start px-3.5 py-1.5 rounded-full gold-btn text-xs cursor-pointer"
                  >
                    Book Now →
                  </button>
                </div>

                <div className="gold-card rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#f3cd82]" />
                      <h3 className="font-semibold text-[#f5efe6] text-base">Loyalty Program</h3>
                    </div>
                    <p className="text-xs text-[#a89b88] mt-1.5">
                      Earn points, stamps & special rewards
                    </p>
                  </div>
                  <button
                    onClick={() => setTab("GROWTH")}
                    className="mt-3 self-start px-3.5 py-1.5 rounded-full gold-btn text-xs cursor-pointer"
                  >
                    View Rewards →
                  </button>
                </div>
              </div>

              {/* Bottom Bento Row: Our Menu + Live Floor + Recent Orders */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Our Menu Preview */}
                <div className="gold-card rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-serif font-semibold text-lg text-[#f5efe6]">Our Menu</h3>
                      <div className="text-xs italic text-[#f3cd82]">Crafted with Love</div>
                    </div>
                    <button
                      onClick={() => setTab("QR_MENU")}
                      className="px-3 py-1.5 rounded-full bg-[#1a1510] border border-[#e4b566]/30 text-[#f3cd82] text-xs hover:bg-[#241d15] cursor-pointer"
                    >
                      View Full Menu →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {categoriesPreview.map((cat) => (
                      <button
                        key={cat.title}
                        onClick={() => setTab("QR_MENU")}
                        className="p-3.5 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 hover:border-[#e4b566]/45 text-left transition cursor-pointer"
                      >
                        <div className="text-2xl mb-1.5">{cat.emoji}</div>
                        <div className="text-sm font-medium text-[#f5efe6]">{cat.title}</div>
                        <div className="text-[11px] text-[#8e8270]">{cat.count} dishes</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Floor Tables */}
                <div className="gold-card rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-serif font-semibold text-lg text-[#f5efe6]">Live Floor</h3>
                      <div className="text-xs text-[#8e8270]">8 QR-enabled tables</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#e4b566]/15 text-[#f3cd82] text-xs font-medium">
                      94.6% OCR
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {data.tables.map((t) => (
                      <div
                        key={t.id}
                        className={`p-2.5 rounded-xl border text-center ${t.status === "OCCUPIED"
                            ? "bg-[#e4b566]/15 border-[#e4b566]/40 text-[#f3cd82]"
                            : t.status === "RESERVED"
                              ? "bg-indigo-500/15 border-indigo-400/30 text-indigo-300"
                              : "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                          }`}
                      >
                        <div className="text-xs font-bold">T{t.number}</div>
                        <div className="text-[10px] opacity-80">{t.capacity}p</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders */}
                <div className="gold-card rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-serif font-semibold text-lg text-[#f5efe6]">Recent Orders</h3>
                    <button
                      onClick={() => setTab("QR_MENU")}
                      className="px-3 py-1.5 rounded-full bg-[#1a1510] border border-[#e4b566]/30 text-[#f3cd82] text-xs cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {data.orders.slice(0, 3).map((o) => {
                      const items = JSON.parse(o.itemsJson) as Array<{ name: string; qty: number }>;
                      return (
                        <div
                          key={o.id}
                          className="p-3 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#f5efe6] truncate">
                              {items[0]?.name}
                            </div>
                            <div className="text-[11px] text-[#8e8270]">
                              {o.table ? `Table ${o.table.number}` : o.type} • ₹
                              {(o.totalCents / 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${o.status === "READY" || o.status === "SERVED"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-[#e4b566]/20 text-[#f3cd82]"
                                }`}
                            >
                              {o.status}
                            </span>
                            {o.status !== "SERVED" && (
                              <button
                                onClick={() =>
                                  advanceOrderStatus(
                                    o.id,
                                    o.status === "PENDING"
                                      ? "PREPARING"
                                      : o.status === "PREPARING"
                                        ? "READY"
                                        : "SERVED"
                                  )
                                }
                                className="px-2 py-0.5 rounded-md bg-[#1e1913] text-[#f3cd82] text-[10px] border border-[#e4b566]/25 cursor-pointer"
                              >
                                Next
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "QR_MENU" && (
            <QrMenuSection
              tables={data.tables}
              menuItems={data.menuItems}
              onOrderCreated={fetchOverview}
              onMenuUpdated={fetchOverview}
            />
          )}

          {tab === "BOOKINGS" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 gold-card rounded-2xl p-5">
                <h2 className="font-serif font-semibold text-lg text-[#f5efe6] mb-4">
                  Table Reservations
                </h2>
                <form onSubmit={createBooking} className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-5">
                  <input
                    type="text"
                    value={bName}
                    onChange={(e) => setBName(e.target.value)}
                    placeholder="Guest name"
                    className="rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={bPhone}
                    onChange={(e) => setBPhone(e.target.value)}
                    placeholder="Phone (+91...)"
                    className="rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={bSize}
                    onChange={(e) => setBSize(Number(e.target.value))}
                    className="rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-xs"
                  />
                  <button type="submit" className="rounded-xl gold-btn text-xs px-4 py-2 cursor-pointer">
                    Book Table
                  </button>
                  <input
                    type="text"
                    value={bNotes}
                    onChange={(e) => setBNotes(e.target.value)}
                    placeholder="Dietary or seating notes (e.g. vegan, patio)"
                    className="sm:col-span-4 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
                  />
                </form>

                <div className="space-y-2.5">
                  {data.bookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-xl border border-[#e4b566]/15 bg-[#120f0c] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#f5efe6]">{b.guestName}</span>
                          <span className="text-xs text-[#a89b88]">
                            {b.partySize} guests • {b.table?.label ?? "Auto-assigned"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#1e1913] text-[11px] font-medium text-[#f3cd82]">
                            {b.source}
                          </span>
                        </div>
                        <div className="text-xs text-[#8e8270] mt-0.5">
                          {new Date(b.slotTime).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                          {b.notes ? ` • ${b.notes}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${b.status === "CONFIRMED"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : b.status === "NO_SHOW"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-[#1e1913] text-[#bfb3a2]"
                            }`}
                        >
                          {b.status}
                        </span>
                        {b.status === "CONFIRMED" && (
                          <>
                            <button
                              onClick={() => updateBookingStatus(b.id, "COMPLETED")}
                              className="px-2.5 py-1 rounded-lg gold-btn text-xs cursor-pointer"
                            >
                              Seat
                            </button>
                            <button
                              onClick={() => updateBookingStatus(b.id, "NO_SHOW")}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs cursor-pointer"
                            >
                              No-Show
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="gold-card rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <LayoutList className="w-5 h-5 text-[#e4b566]" />
                  <h2 className="font-serif font-semibold text-lg text-[#f5efe6]">
                    WhatsApp Live Waitlist
                  </h2>
                </div>
                <form onSubmit={joinWaitlist} className="space-y-2 mb-4">
                  <input
                    type="text"
                    value={wName}
                    onChange={(e) => setWName(e.target.value)}
                    placeholder="Guest name"
                    className="w-full rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={wPhone}
                      onChange={(e) => setWPhone(e.target.value)}
                      placeholder="WhatsApp phone"
                      className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={wSize}
                      onChange={(e) => setWSize(Number(e.target.value))}
                      className="w-16 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-2.5 py-2 text-xs"
                    />
                  </div>
                  <button type="submit" className="w-full rounded-xl gold-btn text-xs py-2 cursor-pointer">
                    Add to Waitlist
                  </button>
                </form>

                <div className="space-y-2">
                  {data.waitlist.map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#f5efe6]">
                          #{w.position} {w.guestName} ({w.partySize} pax)
                        </div>
                        <div className="text-[#8e8270]">
                          ~{w.estimatedWaitMin} min • {w.status}
                        </div>
                      </div>
                      {w.status === "WAITING" && (
                        <button
                          onClick={() => seatWaitlist(w.id)}
                          className="px-2.5 py-1 rounded-lg gold-btn font-medium cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                          Seat
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "AI_RECEPTIONIST" && (
            <AiReceptionistPanel
              conversations={data.conversations}
              faqs={data.faqs}
              guests={data.guests}
              onRefresh={fetchOverview}
            />
          )}

          {tab === "GROWTH" && (
            <GrowthAnalyticsPanel data={data} onRefresh={fetchOverview} mode="GROWTH" />
          )}

          {tab === "SITE_PLANS" && (
            <SiteManagerAndPricing restaurant={data.restaurant} onUpdated={fetchOverview} />
          )}

          {tab === "INTEGRATIONS" && (
            <GrowthAnalyticsPanel data={data} onRefresh={fetchOverview} mode="INTEGRATIONS" />
          )}
        </main>

        {/* Luxury Footer */}
        <footer className="border-t border-[#e4b566]/15 bg-[#0c0a08] px-6 py-3.5 text-xs text-[#a89b88]">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-5">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#e4b566]" /> {data.restaurant.address}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#e4b566]" /> {data.restaurant.phone}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#e4b566]" /> Mon – Sun: 11:30 AM – 12:30 AM
              </span>
            </div>
            <div className="text-[#f3cd82] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Powered by Nikdine OS
            </div>
          </div>
        </footer>
      </div>

      {/* Floating Website AI Chat Widget */}
      <div className="fixed bottom-5 right-5 z-40">
        {widgetOpen ? (
          <div className="w-80 sm:w-96 gold-card rounded-2xl shadow-2xl flex flex-col h-96 overflow-hidden">
            <div className="bg-[#16120d] border-b border-[#e4b566]/25 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f3cd82]">
                <Bot className="w-4 h-4" />
                Nikdine Concierge
              </div>
              <button
                onClick={() => setWidgetOpen(false)}
                className="text-[#a89b88] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 p-3 overflow-y-auto space-y-2.5 bg-[#0c0a08]">
              {widgetMsgs.map((m, idx) => (
                <div
                  key={idx}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs whitespace-pre-line ${m.role === "user"
                      ? "ml-auto gold-btn"
                      : "bg-[#17130f] border border-[#e4b566]/20 text-[#f5efe6]"
                    }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={sendWidgetMessage}
              className="p-2.5 border-t border-[#e4b566]/20 flex gap-2 bg-[#120f0c]"
            >
              <input
                type="text"
                value={widgetInput}
                onChange={(e) => setWidgetInput(e.target.value)}
                placeholder="Ask about tables, menu, hours..."
                className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#090807] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl gold-btn cursor-pointer">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => setWidgetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full gold-btn text-sm shadow-2xl cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            AI Concierge
          </button>
        )}
      </div>
    </div>
  );
}
