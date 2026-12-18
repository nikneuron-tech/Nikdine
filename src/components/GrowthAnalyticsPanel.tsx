"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Megaphone,
  PartyPopper,
  Plug,
  Send,
  Star,
  ThumbsUp,
} from "lucide-react";
import type { OverviewData } from "@/types/nikdine";

interface Props {
  data: OverviewData;
  onRefresh: () => void;
  mode: "GROWTH" | "INTEGRATIONS";
}

export default function GrowthAnalyticsPanel({ data, onRefresh, mode }: Props) {
  const [fbName, setFbName] = useState("");
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState("");

  const [campTitle, setCampTitle] = useState("");
  const [campType, setCampType] = useState<"WIN_BACK" | "FESTIVAL" | "OFFER">("WIN_BACK");

  const [eventHost, setEventHost] = useState("");
  const [eventGuests, setEventGuests] = useState(25);
  const [eventType, setEventType] = useState("Birthday Celebration");

  const [webhookUrl, setWebhookUrl] = useState("");

  const totalBookings = data.bookings.length;
  const totalCovers = data.bookings.reduce((s, b) => s + b.partySize, 0);
  const noShows = data.bookings.filter((b) => b.status === "NO_SHOW").length;
  const noShowRate = totalBookings > 0 ? Math.round((noShows / totalBookings) * 100) : 0;
  const repeatGuests = data.guests.filter((g) => g.visitCount > 1).length;
  const repeatRate =
    data.guests.length > 0 ? Math.round((repeatGuests / data.guests.length) * 100) : 0;
  const avgOrderInr =
    data.orders.length > 0
      ? Math.round(data.orders.reduce((s, o) => s + o.totalCents, 0) / data.orders.length / 100)
      : 0;

  const sortedByOrders = [...data.menuItems].sort((a, b) => b.orderCount - a.orderCount);
  const bestDish = sortedByOrders[0];
  const worstDish = sortedByOrders[sortedByOrders.length - 1];
  const viewedRarelyOrdered = data.menuItems.filter(
    (m) => m.viewCount >= 180 && m.orderCount <= 40
  );

  const slowWeekendCount = data.feedbacks.filter((f) =>
    f.tags.toLowerCase().includes("slow weekend service")
  ).length;

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!fbComment.trim()) return;
    await fetch("/api/growth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "FEEDBACK",
        guestName: fbName || "Walk-in Guest",
        rating: fbRating,
        comment: fbComment,
      }),
    });
    setFbName("");
    setFbComment("");
    onRefresh();
  }

  async function createCampaign(sendNow: boolean) {
    if (!campTitle.trim()) return;
    await fetch("/api/growth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "CAMPAIGN",
        title: campTitle,
        type: campType,
        sendNow,
      }),
    });
    setCampTitle("");
    onRefresh();
  }

  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventHost.trim()) return;
    await fetch("/api/growth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "EVENT",
        hostName: eventHost,
        guestCount: eventGuests,
        eventType,
        packageName: "Chef's Wood-Fired Grazing + Mocktail Bar",
      }),
    });
    setEventHost("");
    onRefresh();
  }

  async function stampGuest(guestId: string) {
    await fetch("/api/growth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "LOYALTY_STAMP", guestId }),
    });
    onRefresh();
  }

  async function toggleIntegration(id: string, enabled: boolean) {
    await fetch("/api/growth", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "INTEGRATION", id, enabled: !enabled }),
    });
    onRefresh();
  }

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (!webhookUrl.trim()) return;
    await fetch("/api/growth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "WEBHOOK", url: webhookUrl }),
    });
    setWebhookUrl("");
    onRefresh();
  }

  if (mode === "INTEGRATIONS") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Plug className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">POS, Aggregator & Channel Integrations</h3>
          </div>
          <div className="space-y-3">
            {data.integrations.map((intg) => (
              <div
                key={intg.id}
                className="flex items-center justify-between p-3.5 rounded-xl border border-[#e4b566]/15 bg-[#120f0c]"
              >
                <div>
                  <div className="font-medium text-sm text-[#f5efe6]">
                    {intg.provider.replace(/_/g, " ")}
                  </div>
                  <div className="text-xs text-[#8e8270]">
                    {intg.lastSyncAt
                      ? `Last synced ${new Date(intg.lastSyncAt).toLocaleTimeString("en-IN")}`
                      : "Not synced yet"}
                  </div>
                </div>
                <button
                  onClick={() => toggleIntegration(intg.id, intg.enabled)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    intg.enabled
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
                      : "bg-[#1e1913] text-[#bfb3a2] border border-[#e4b566]/20 hover:border-[#e4b566]/45"
                  }`}
                >
                  {intg.enabled ? "Connected" : "Connect"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="gold-card rounded-2xl p-5">
            <h3 className="font-semibold text-[#f5efe6] mb-3">Webhooks & Custom Events</h3>
            <div className="space-y-2 mb-4">
              {data.webhooks.map((w) => (
                <div key={w.id} className="p-3 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs">
                  <div className="font-mono text-[#f3cd82] break-all">{w.url}</div>
                  <div className="text-[#8e8270] mt-1">Events: {w.events}</div>
                </div>
              ))}
            </div>
            <form onSubmit={addWebhook} className="flex gap-2">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-pos.com/webhooks/nikdine"
                className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
              />
              <button type="submit" className="px-4 py-2 rounded-xl gold-btn text-xs cursor-pointer">
                Add Webhook
              </button>
            </form>
          </div>

          <div className="gold-card rounded-2xl p-5">
            <h3 className="font-semibold text-sm text-[#f5efe6] mb-1">Public REST API</h3>
            <p className="text-xs text-[#a89b88] mb-3">
              Live restaurant menu, hours & table availability JSON endpoint:
            </p>
            <a
              href="/api/public/v1/restaurant"
              target="_blank"
              rel="noreferrer"
              className="inline-block px-3.5 py-2 rounded-xl bg-[#120f0c] border border-[#e4b566]/30 text-[#f3cd82] font-mono text-xs hover:bg-[#1e1913]"
            >
              GET /api/public/v1/restaurant ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {slowWeekendCount >= 2 && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-3 text-rose-200">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="text-sm">
            <span className="font-semibold">Recurring Complaint Alert:</span> {slowWeekendCount} recent
            guests mentioned <span className="underline">slow weekend service</span> in private feedback.
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Bookings", value: totalBookings, accent: "text-[#f5efe6]" },
          { label: "Total Covers", value: totalCovers, accent: "text-[#f5efe6]" },
          { label: "No-Show Rate", value: `${noShowRate}%`, accent: "text-[#f3cd82]" },
          { label: "Repeat Customer Rate", value: `${repeatRate}%`, accent: "text-emerald-400" },
          { label: "Avg Order Value", value: `₹${avgOrderInr}`, accent: "text-[#f3cd82]" },
        ].map((k) => (
          <div key={k.label} className="gold-card rounded-2xl p-4">
            <div className="text-xs text-[#a89b88]">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 ${k.accent}`}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="gold-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Dish Performance & QR Table Scans</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <div className="text-xs text-emerald-300 font-medium">Best Selling Dish</div>
              <div className="font-semibold text-[#f5efe6] mt-1">
                {bestDish?.imageEmoji} {bestDish?.name}
              </div>
              <div className="text-xs text-emerald-300 mt-0.5">{bestDish?.orderCount} orders</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#e4b566]/10 border border-[#e4b566]/25">
              <div className="text-xs text-[#f3cd82] font-medium">Lowest Ordered Dish</div>
              <div className="font-semibold text-[#f5efe6] mt-1">
                {worstDish?.imageEmoji} {worstDish?.name}
              </div>
              <div className="text-xs text-[#f3cd82] mt-0.5">{worstDish?.orderCount} orders</div>
            </div>
          </div>

          {viewedRarelyOrdered.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs text-[#bfb3a2]">
              <span className="font-semibold text-[#f3cd82]">Viewed but Rarely Ordered: </span>
              {viewedRarelyOrdered
                .map((m) => `${m.name} (${m.viewCount} views / ${m.orderCount} orders)`)
                .join(" • ")}
            </div>
          )}

          <div className="mt-4">
            <div className="text-xs font-medium text-[#a89b88] mb-2">QR Scans by Table</div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {data.tables.map((t) => (
                <div
                  key={t.id}
                  className="p-2 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-center"
                >
                  <div className="text-xs font-semibold text-[#dcd2c3]">T{t.number}</div>
                  <div className="text-sm font-bold text-[#f3cd82]">{t.scansCount}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="gold-card rounded-2xl p-5 flex flex-col justify-between bg-gradient-to-br from-[#19241b] to-[#0f1410] border-emerald-500/25">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Daily WhatsApp Owner Digest
            </div>
            <h3 className="text-lg font-serif font-semibold text-[#f5efe6] mt-1">
              Nikdine Bistro Summary
            </h3>
            <div className="mt-4 space-y-2 text-xs text-emerald-100 font-mono bg-black/35 border border-emerald-500/20 p-3.5 rounded-xl">
              <p>📅 Bookings: {totalBookings} ({totalCovers} covers)</p>
              <p>🍽️ Top Dish: {bestDish?.name}</p>
              <p>💳 Avg Order: ₹{avgOrderInr}</p>
              <p>⭐ Positive Reviews: {data.feedbacks.filter((f) => f.sentiment === "POSITIVE").length}</p>
              <p>⚠️ Alert: {slowWeekendCount} slow weekend service tags</p>
            </div>
          </div>
          <div className="text-[11px] text-emerald-300/80 mt-3">
            Auto-delivered daily at 11:30 PM & Mondays 9:00 AM via WhatsApp Cloud.
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Loyalty Program & Guest Memory</h3>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {data.guests.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl border border-[#e4b566]/15 bg-[#120f0c] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-medium text-sm text-[#f5efe6]">
                    {g.name}{" "}
                    <span className="text-xs font-mono text-[#8e8270]">({g.referralCode})</span>
                  </div>
                  <div className="text-xs text-[#a89b88]">
                    {g.loyaltyPoints} pts • {g.stampsCount}/10 stamps •{" "}
                    {g.optInMarketing ? "Opted-in" : "Opted-out"}
                  </div>
                </div>
                <button
                  onClick={() => stampGuest(g.id)}
                  className="px-2.5 py-1.5 rounded-lg gold-btn text-xs cursor-pointer"
                >
                  +1 Stamp
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <ThumbsUp className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Post-Visit Feedback & Review Routing</h3>
          </div>
          <form onSubmit={submitFeedback} className="space-y-2 mb-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                placeholder="Guest name"
                className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
              />
              <select
                value={fbRating}
                onChange={(e) => setFbRating(Number(e.target.value))}
                className="rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-3 py-1.5 text-xs"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars ({r >= 4 ? "→ Google Review" : "→ Private"})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Feedback comment..."
                className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl gold-btn text-xs cursor-pointer">
                Submit
              </button>
            </div>
          </form>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {data.feedbacks.map((f) => (
              <div key={f.id} className="p-2.5 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#f5efe6] flex items-center gap-1">
                    {f.guestName} • <Star className="w-3 h-3 fill-[#e4b566] text-[#e4b566]" /> {f.rating}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      f.routedTo === "GOOGLE_REVIEW"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {f.routedTo}
                  </span>
                </div>
                <p className="text-[#a89b88] mt-1">{f.comment}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Megaphone className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Win-Back & Festival Campaign Builder</h3>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={campTitle}
              onChange={(e) => setCampTitle(e.target.value)}
              placeholder="Campaign title (e.g. Diwali Tasting Night)"
              className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
            />
            <select
              value={campType}
              onChange={(e) => setCampType(e.target.value as "WIN_BACK" | "FESTIVAL" | "OFFER")}
              className="rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-2.5 py-1.5 text-xs"
            >
              <option value="WIN_BACK">30-Day Win-Back</option>
              <option value="FESTIVAL">Festival</option>
              <option value="OFFER">Special Offer</option>
            </select>
            <button
              onClick={() => createCampaign(true)}
              className="px-3 py-1.5 rounded-xl gold-btn text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Launch
            </button>
          </div>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {data.campaigns.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#f5efe6]">
                  <span>{c.title}</span>
                  <span className="text-emerald-400">
                    {c.status} ({c.audienceCount} opt-in)
                  </span>
                </div>
                <p className="text-[#a89b88] mt-1">{c.copyText}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <PartyPopper className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Private Parties & Event Deposits</h3>
          </div>
          <form onSubmit={createEvent} className="flex flex-wrap gap-2 mb-3">
            <input
              type="text"
              value={eventHost}
              onChange={(e) => setEventHost(e.target.value)}
              placeholder="Host name"
              className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
            />
            <input
              type="number"
              min={10}
              value={eventGuests}
              onChange={(e) => setEventGuests(Number(e.target.value))}
              className="w-20 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="w-36 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] px-2.5 py-1.5 text-xs"
            />
            <button type="submit" className="px-3 py-1.5 rounded-xl gold-btn text-xs cursor-pointer">
              Book Event
            </button>
          </form>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {data.eventBookings.map((ev) => (
              <div key={ev.id} className="p-3 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#f5efe6]">
                  <span>
                    {ev.hostName} — {ev.eventType} ({ev.guestCount} pax)
                  </span>
                  <span className="text-[#f3cd82]">
                    Deposit ₹{(ev.depositCents / 100).toFixed(0)}
                  </span>
                </div>
                <div className="text-[#8e8270] mt-0.5">{ev.packageName}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
