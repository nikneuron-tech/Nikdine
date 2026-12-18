"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, ShoppingBag, Sparkles, CheckCircle2, Plus, Minus, X } from "lucide-react";
import type { MenuItem, TableItem } from "@/types/nikdine";

interface Props {
  tables: TableItem[];
  menuItems: MenuItem[];
  onOrderCreated: () => void;
  onMenuUpdated: () => void;
}

export default function QrMenuSection({
  tables,
  menuItems,
  onOrderCreated,
  onMenuUpdated,
}: Props) {
  const [selectedTable, setSelectedTable] = useState<TableItem | null>(tables[0] ?? null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [dietFilter, setDietFilter] = useState<string>("ALL");
  const [orderType, setOrderType] = useState<"DINE_IN_QR" | "TAKEAWAY">("DINE_IN_QR");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastOrderMsg, setLastOrderMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedTable && tables[0]) setSelectedTable(tables[0]);
  }, [tables, selectedTable]);

  useEffect(() => {
    if (!selectedTable) return;
    const url = `${typeof window !== "undefined" ? window.location.origin : "https://nikdine.app"}/?table=${selectedTable.qrToken}`;
    QRCode.toDataURL(url, { width: 180, margin: 1 }).then(setQrDataUrl).catch(() => {});
  }, [selectedTable]);

  const filteredMenu = menuItems.filter((item) => {
    if (dietFilter === "ALL") return true;
    return item.dietaryTags.toLowerCase().includes(dietFilter.toLowerCase());
  });

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const item = menuItems.find((m) => m.id === id);
      return item ? { ...item, qty } : null;
    })
    .filter(Boolean) as Array<MenuItem & { qty: number }>;

  const totalCents = cartItems.reduce((s, i) => s + i.priceCents * i.qty, 0);

  async function placeOrder(payNow: boolean) {
    if (cartItems.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId: orderType === "DINE_IN_QR" ? selectedTable?.id : null,
          type: orderType,
          payNow,
          notes,
          items: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            qty: i.qty,
            priceCents: i.priceCents,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCart({});
        setNotes("");
        setLastOrderMsg(
          `Order #${data.order.id.slice(-5).toUpperCase()} placed (${payNow ? "Paid instantly" : `Pay link: ${data.order.paymentLink}`})`
        );
        onOrderCreated();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleAvailability(item: MenuItem) {
    await fetch("/api/menu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isAvailable: !item.isAvailable }),
    });
    onMenuUpdated();
  }

  async function simulateMenuScan() {
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scannedItems: [
          {
            name: "Charred Broccoli & Sesame Bao",
            description: "Steamed fluffy bao, crispy shallots, chili oil",
            category: "Starters",
            priceCents: 46500,
            dietaryTags: "vegan",
            imageEmoji: "🥟",
          },
        ],
      }),
    });
    const data = await res.json();
    setScanResult(`Menu Scan OCR complete: ${data.accuracyPercent}% accuracy — imported "${data.created?.[0]?.name}"`);
    onMenuUpdated();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 cols: Digital Menu & QR Table Selector */}
      <div className="lg:col-span-2 space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">QR Menu & Dine-In Ordering</h2>
              <p className="text-sm text-slate-500">
                Select a table QR code or test menu scan OCR import (Phase 2)
              </p>
            </div>
            <button
              onClick={simulateMenuScan}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-sm font-medium hover:bg-amber-100 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Simulate Menu Scan Import
            </button>
          </div>

          {scanResult && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {scanResult}
              </span>
              <button onClick={() => setScanResult(null)} className="text-emerald-600 hover:text-emerald-900">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dietary Filter Pills */}
          <div className="flex flex-wrap gap-2 mb-4">
            {["ALL", "vegan", "vegetarian", "gluten-free", "spicy", "chef-special"].map((tag) => (
              <button
                key={tag}
                onClick={() => setDietFilter(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition cursor-pointer ${
                  dietFilter === tag
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tag === "ALL" ? "All Dishes" : tag}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className={`border rounded-xl p-4 flex flex-col justify-between transition ${
                  item.isAvailable ? "border-slate-200 bg-white" : "border-slate-200 bg-slate-50 opacity-65"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{item.imageEmoji}</span>
                      <div>
                        <h3 className="font-medium text-slate-900 text-sm">{item.name}</h3>
                        <span className="text-xs text-slate-400">{item.category}</span>
                      </div>
                    </div>
                    <span className="font-semibold text-slate-900 text-sm">
                      ₹{(item.priceCents / 100).toFixed(0)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">{item.description}</p>
                  {item.dietaryTags && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {item.dietaryTags.split(",").map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium"
                        >
                          {t.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => toggleAvailability(item)}
                    className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    {item.isAvailable ? "Mark Sold Out" : "Mark Available"}
                  </button>
                  <div className="flex items-center gap-2">
                    {cart[item.id] ? (
                      <div className="flex items-center gap-1.5 bg-slate-100 rounded-lg px-2 py-1">
                        <button
                          onClick={() =>
                            setCart((c) => ({ ...c, [item.id]: Math.max(0, (c[item.id] || 0) - 1) }))
                          }
                          className="p-0.5 hover:text-slate-900 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-semibold w-4 text-center">{cart[item.id]}</span>
                        <button
                          onClick={() => setCart((c) => ({ ...c, [item.id]: (c[item.id] || 0) + 1 }))}
                          className="p-0.5 hover:text-slate-900 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        disabled={!item.isAvailable}
                        onClick={() => setCart((c) => ({ ...c, [item.id]: 1 }))}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Col: Table QR Code + Cart Checkout */}
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <QrCode className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Table QR Generator</h3>
          </div>
          <select
            value={selectedTable?.id ?? ""}
            onChange={(e) => setSelectedTable(tables.find((t) => t.id === e.target.value) ?? null)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm mb-4 bg-white"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} ({t.capacity} seats) — {t.scansCount} scans
              </option>
            ))}
          </select>
          {qrDataUrl && (
            <div className="flex flex-col items-center p-4 bg-slate-50 rounded-xl border border-slate-100">
              <img src={qrDataUrl} alt="Table QR Code" className="w-40 h-40 rounded-lg" />
              <span className="text-xs text-slate-500 mt-2 font-mono">{selectedTable?.qrToken}</span>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold text-slate-900">Guest Order Cart</h3>
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                onClick={() => setOrderType("DINE_IN_QR")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  orderType === "DINE_IN_QR" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"
                }`}
              >
                Dine-In QR
              </button>
              <button
                onClick={() => setOrderType("TAKEAWAY")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  orderType === "TAKEAWAY" ? "bg-white shadow-sm text-slate-900" : "text-slate-500"
                }`}
              >
                Takeaway
              </button>
            </div>
          </div>

          {cartItems.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              Add dishes from the menu to simulate a QR or takeaway order.
            </p>
          ) : (
            <div className="space-y-3">
              {cartItems.map((i) => (
                <div key={i.id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">
                    {i.qty}× {i.name}
                  </span>
                  <span className="font-medium text-slate-900">
                    ₹{((i.priceCents * i.qty) / 100).toFixed(0)}
                  </span>
                </div>
              ))}
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Kitchen notes (e.g. no peanuts, extra spicy)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between font-semibold text-slate-900">
                <span>Total</span>
                <span>₹{(totalCents / 100).toFixed(0)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  disabled={submitting}
                  onClick={() => placeOrder(true)}
                  className="px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                >
                  Pay Now & Place
                </button>
                <button
                  disabled={submitting}
                  onClick={() => placeOrder(false)}
                  className="px-3 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
                >
                  Send Pay Link
                </button>
              </div>
            </div>
          )}

          {lastOrderMsg && (
            <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {lastOrderMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
