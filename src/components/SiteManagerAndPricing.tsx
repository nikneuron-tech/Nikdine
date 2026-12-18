"use client";

import React, { useState } from "react";
import { Check, Crown, Globe, MapPin, Navigation, Save } from "lucide-react";
import type { Restaurant } from "@/types/nikdine";

interface Props {
  restaurant: Restaurant;
  onUpdated: () => void;
}

export default function SiteManagerAndPricing({ restaurant, onUpdated }: Props) {
  const [name, setName] = useState(restaurant.name);
  const [tagline, setTagline] = useState(restaurant.tagline);
  const [address, setAddress] = useState(restaurant.address);
  const [phone, setPhone] = useState(restaurant.phone);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function saveSite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/restaurant", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, tagline, address, phone }),
    });
    if (res.ok) {
      setSavedMsg("Live site details updated!");
      onUpdated();
    }
  }

  const plans = [
    {
      name: "Starter",
      price: "₹999",
      period: "/mo",
      tag: "P1 MVP",
      features: ["Responsive Site & PWA", "QR Menu & Dietary Filters", "3-Tap Table Booking", "Geo Map & Parking Notes"],
    },
    {
      name: "Growth",
      price: "₹2,999",
      period: "/mo",
      tag: "Most Popular",
      highlight: true,
      features: ["Everything in Starter", "UPI Ordering & Split Bill", "Live Digital Queue", "WhatsApp Bot & AI Receptionist"],
    },
    {
      name: "Pro",
      price: "₹5,999",
      period: "/mo",
      tag: "14-Day Free Trial",
      features: ["Everything in Growth", "AI Menu Scan & Re-scan", "Loyalty, Win-Back & Campaigns", "POS, Zomato/Swiggy & Analytics"],
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "",
      tag: "Multi-Branch",
      features: ["White-Label Domain", "Voice AI Phone Concierge", "Multi-Branch Management", "Dedicated SLA & Webhooks"],
    },
  ];

  const bundles = [
    { title: "Dine-in Boost", desc: "QR Ordering + UPI Split Bill + Call Waiter + Menu Scan" },
    { title: "Always-On Front Desk", desc: "WhatsApp Cloud Bot + AI Receptionist + Live Queue" },
    { title: "Win-Back Pack", desc: "30-Day Inactive Campaigns + Loyalty Stamps + Review Routing" },
    { title: "Delivery Starter", desc: "Delivery Zones + Zomato/Swiggy Sync + Live Rider Tracking" },
  ];

  return (
    <div className="space-y-6">
      {/* Owner Site Manager + Geo Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-serif font-semibold text-lg text-[#f5efe6]">
              Owner Self-Service (Site Manager)
            </h3>
          </div>
          <form onSubmit={saveSite} className="space-y-3">
            <div>
              <label className="text-xs text-[#a89b88] block mb-1">Restaurant Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-[#a89b88] block mb-1">Hero Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#a89b88] block mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-[#a89b88] block mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl gold-btn text-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Live Preview
            </button>
            {savedMsg && <div className="text-xs text-emerald-400">{savedMsg}</div>}
          </form>
        </div>

        {/* Geo Map & Parking Notes */}
        <div className="gold-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#e4b566]" />
                <h3 className="font-serif font-semibold text-lg text-[#f5efe6]">
                  Location, Directions & Parking
                </h3>
              </div>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(restaurant.address)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1a1510] border border-[#e4b566]/30 text-[#f3cd82] text-xs"
              >
                <Navigation className="w-3.5 h-3.5" />
                Get Directions
              </a>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#e4b566]/20 bg-[#120f0c] h-44 flex flex-col items-center justify-center p-4 text-center">
              <MapPin className="w-8 h-8 text-[#f3cd82] mb-2" />
              <div className="text-sm font-semibold text-[#f5efe6]">{restaurant.name}</div>
              <div className="text-xs text-[#a89b88] mt-1">{restaurant.address}</div>
              <div className="mt-3 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px]">
                Complimentary Valet Parking at 100 Feet Rd Entrance
              </div>
            </div>
          </div>
          <p className="text-xs text-[#8e8270] mt-3">
            Google Business Profile synced • Nearest Metro: Indiranagar (450m)
          </p>
        </div>
      </div>

      {/* Pricing Plans */}
      <div className="gold-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-serif font-semibold text-xl text-[#f5efe6]">
              Nikdine Plans & Combo Bundles
            </h3>
            <p className="text-xs text-[#a89b88]">
              14-day Pro trial included • Annual billing discount available
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e4b566]/15 border border-[#e4b566]/30 text-[#f3cd82] text-xs font-medium">
            <Crown className="w-3.5 h-3.5" /> Transparent SaaS Pricing
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-5 border flex flex-col justify-between ${
                p.highlight
                  ? "bg-gradient-to-b from-[#231b11] to-[#120f0c] border-[#e4b566]"
                  : "bg-[#120f0c] border-[#e4b566]/20"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-serif font-bold text-lg text-[#f5efe6]">{p.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#e4b566]/15 text-[#f3cd82] font-semibold">
                    {p.tag}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-[#f3cd82]">{p.price}</span>
                  <span className="text-xs text-[#8e8270]">{p.period}</span>
                </div>
                <ul className="mt-4 space-y-2 text-xs text-[#cfc4b4]">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button className="mt-5 w-full py-2 rounded-xl gold-btn text-xs cursor-pointer">
                Start 14-Day Trial
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          {bundles.map((b) => (
            <div
              key={b.title}
              className="p-3.5 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs"
            >
              <div className="font-semibold text-[#f3cd82]">{b.title}</div>
              <div className="text-[#8e8270] mt-1">{b.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

