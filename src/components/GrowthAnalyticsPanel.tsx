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

  // Recurring complaint alert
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
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Plug className="w-5 h-5 text-slate-700" />
            <h3 className="font-semibold text-slate-900">POS, Aggregator & Channel Integrations</h3>
          </div>
          <div className="space-y-3">
            {data.integrations.map((intg) => (
              <div
                key={intg.id}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200"
              >
                <div>
                  <div className="font-medium text-sm text-slate-900">
                    {intg.provider.replace(/_/g, " ")}
                  </div>
                  <div className="text-xs text-slate-400">
                    {intg.lastSyncAt
                      ? `Last synced ${new Date(intg.lastSyncAt).toLocaleTimeString("en-IN")}`
                      : "Not synced yet"}
                  </div>
                </div>
                <button
                  onClick={() => toggleIntegration(intg.id, intg.enabled)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    intg.enabled
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {intg.enabled ? "Connected" : "Connect"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="font-semibold text-slate-900 mb-2">Webhooks & Custom Events</h3>
            <div className="space-y-2 mb-4">
              {data.webhooks.map((w) => (
                <div key={w.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="font-mono text-slate-800 break-all">{w.url}</div>
                  <div className="text-slate-500 mt-1">Events: {w.events}</div>
                </div>
              ))}
            </div>
            <form onSubmit={addWebhook} className="flex gap-2">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-pos.com/webhooks/nikdine"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Add Webhook
              </button>
            </form>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 shadow-sm">
            <h3 className="font-semibold text-sm mb-1">Public REST API</h3>
            <p className="text-xs text-slate-400 mb-3">
              Live restaurant menu, hours & table availability JSON endpoint:
            </p>
            <a
              href="/api/public/v1/restaurant"
              target="_blank"
              rel="noreferrer"
              className="inline-block px-3 py-2 rounded-xl bg-slate-800 text-amber-300 font-mono text-xs hover:bg-slate-700"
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
      {/* Recurring Complaint Alert */}
      {slowWeekendCount >= 2 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-sm">
            <span className="font-semibold">Recurring Complaint Alert:</span> {slowWeekendCount} recent
            guests mentioned <span className="underline">slow weekend service</span> in private feedback.
          </div>
        </div>
      )}

      {/* Phase 4 Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">Total Bookings</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalBookings}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">Total Covers</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalCovers}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">No-Show Rate</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{noShowRate}%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">Repeat Customer Rate</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{repeatRate}%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500">Avg Order Value</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">₹{avgOrderInr}</div>
        </div>
      </div>

      {/* Dish Intelligence & WhatsApp Owner Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Dish Performance & QR Table Scans</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-700 font-medium">Best Selling Dish</div>
              <div className="font-semibold text-slate-900 mt-1">
                {bestDish?.imageEmoji} {bestDish?.name}
              </div>
              <div className="text-xs text-emerald-700 mt-0.5">{bestDish?.orderCount} orders</div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs text-amber-800 font-medium">Lowest Ordered Dish</div>
              <div className="font-semibold text-slate-900 mt-1">
                {worstDish?.imageEmoji} {worstDish?.name}
              </div>
              <div className="text-xs text-amber-800 mt-0.5">{worstDish?.orderCount} orders</div>
            </div>
          </div>

          {viewedRarelyOrdered.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-semibold text-slate-800">Viewed but Rarely Ordered: </span>
              {viewedRarelyOrdered.map((m) => `${m.name} (${m.viewCount} views / ${m.orderCount} orders)`).join(" • ")}
            </div>
          )}

          <div className="mt-4">
            <div className="text-xs font-medium text-slate-500 mb-2">QR Scans by Table</div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {data.tables.map((t) => (
                <div key={t.id} className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <div className="text-xs font-semibold text-slate-800">T{t.number}</div>
                  <div className="text-sm font-bold text-amber-600">{t.scansCount}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily WhatsApp Owner Summary */}
        <div className="bg-emerald-950 text-emerald-50 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
              Daily WhatsApp Owner Digest
            </div>
            <h3 className="text-lg font-semibold mt-1">Nikdine Bistro Summary</h3>
            <div className="mt-4 space-y-2 text-xs text-emerald-100 font-mono bg-emerald-900/60 p-3.5 rounded-xl">
              <p>📅 Bookings: {totalBookings} ({totalCovers} covers)</p>
              <p>🍽️ Top Dish: {bestDish?.name}</p>
              <p>💳 Avg Order: ₹{avgOrderInr}</p>
              <p>⭐ Positive Reviews: {data.feedbacks.filter((f) => f.sentiment === "POSITIVE").length}</p>
              <p>⚠️ Alert: {slowWeekendCount} slow weekend service tags</p>
            </div>
          </div>
          <div className="text-[11px] text-emerald-300 mt-3">
            Auto-delivered daily at 11:30 PM & Mondays 9:00 AM via WhatsApp Cloud.
          </div>
        </div>
      </div>

      {/* Loyalty, Feedback Routing, Campaigns & Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Loyalty & Referral */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Loyalty Program & Guest Memory</h3>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {data.guests.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-medium text-sm text-slate-900">
                    {g.name}{" "}
                    <span className="text-xs font-mono text-slate-400">({g.referralCode})</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {g.loyaltyPoints} pts • {g.stampsCount}/10 stamps •{" "}
                    {g.optInMarketing ? "Opted-in" : "Opted-out"}
                  </div>
                </div>
                <button
                  onClick={() => stampGuest(g.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium hover:bg-amber-100 cursor-pointer"
                >
                  +1 Stamp
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Post-Visit Feedback Routing */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <ThumbsUp className="w-5 h-5 text-emerald-600" />
            <h3 className="font-semibold text-slate-900">Post-Visit Feedback & Review Routing</h3>
          </div>
          <form onSubmit={submitFeedback} className="space-y-2 mb-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                placeholder="Guest name"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <select
                value={fbRating}
                onChange={(e) => setFbRating(Number(e.target.value))}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white"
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
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Submit
              </button>
            </div>
          </form>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {data.feedbacks.map((f) => (
              <div key={f.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 flex items-center gap-1">
                    {f.guestName} • <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {f.rating}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      f.routedTo === "GOOGLE_REVIEW"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {f.routedTo}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">{f.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Campaigns Builder */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Megaphone className="w-5 h-5 text-slate-700" />
            <h3 className="font-semibold text-slate-900">Win-Back & Festival Campaign Builder</h3>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={campTitle}
              onChange={(e) => setCampTitle(e.target.value)}
              placeholder="Campaign title (e.g. Diwali Tasting Night)"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
            <select
              value={campType}
              onChange={(e) => setCampType(e.target.value as "WIN_BACK" | "FESTIVAL" | "OFFER")}
              className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="WIN_BACK">30-Day Win-Back</option>
              <option value="FESTIVAL">Festival</option>
              <option value="OFFER">Special Offer</option>
            </select>
            <button
              onClick={() => createCampaign(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Launch
            </button>
          </div>
          <div className="space-y-2 max-h-44 overflow-y-auto">
            {data.campaigns.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>{c.title}</span>
                  <span className="text-emerald-700">{c.status} ({c.audienceCount} opt-in)</span>
                </div>
                <p className="text-slate-600 mt-1">{c.copyText}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Private Events & Parties */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <PartyPopper className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Private Parties & Event Deposits</h3>
          </div>
          <form onSubmit={createEvent} className="flex flex-wrap gap-2 mb-3">
            <input
              type="text"
              value={eventHost}
              onChange={(e) => setEventHost(e.target.value)}
              placeholder="Host name"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
            />
            <input
              type="number"
              min={10}
              value={eventGuests}
              onChange={(e) => setEventGuests(Number(e.target.value))}
              className="w-20 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="w-36 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-medium cursor-pointer"
            >
              Book Event
            </button>
          </form>
          <div className="space-y-2 max-h-44 overflow-y-auto">
            {data.eventBookings.map((ev) => (
              <div key={ev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>{ev.hostName} — {ev.eventType} ({ev.guestCount} pax)</span>
                  <span className="text-emerald-700">Deposit ₹{(ev.depositCents / 100).toFixed(0)}</span>
                </div>
                <div className="text-slate-500 mt-0.5">{ev.packageName}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
