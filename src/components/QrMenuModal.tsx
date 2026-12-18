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
  const activeTable = selectedTable ?? tables[0] ?? null;
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [dietFilter, setDietFilter] = useState<string>("ALL");
  const [orderType, setOrderType] = useState<"DINE_IN_QR" | "TAKEAWAY">("DINE_IN_QR");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastOrderMsg, setLastOrderMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [waiterAlert, setWaiterAlert] = useState<string | null>(null);
  const [splitWays, setSplitWays] = useState<number>(1);
  const [budgetMax, setBudgetMax] = useState<number>(2000);

  useEffect(() => {
    if (!activeTable) return;
    const url = `${typeof window !== "undefined" ? window.location.origin : "https://nikdine.app"}/?table=${activeTable.qrToken}`;
    QRCode.toDataURL(url, {
      width: 180,
      margin: 1,
      color: { dark: "#16110a", light: "#fff8eb" },
    })
      .then(setQrDataUrl)
      .catch(() => { });
  }, [activeTable]);

  const filteredMenu = menuItems.filter((item) => {
    const withinBudget = item.priceCents / 100 <= budgetMax;
    if (!withinBudget) return false;
    if (dietFilter === "ALL") return true;
    if (dietFilter === "jain") {
      return (
        item.dietaryTags.toLowerCase().includes("vegan") ||
        item.dietaryTags.toLowerCase().includes("vegetarian")
      );
    }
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
    setScanResult(
      `Menu Scan OCR complete: ${data.accuracyPercent}% accuracy — imported "${data.created?.[0]?.name}"`
    );
    onMenuUpdated();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 cols: Digital Menu */}
      <div className="lg:col-span-2 space-y-5">
        <div className="gold-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-serif font-semibold text-[#f5efe6]">
                QR Menu & Dine-In Ordering
              </h2>
              <p className="text-sm text-[#a89b88]">
                Select a table QR code or test menu scan OCR import
              </p>
            </div>
            <button
              onClick={simulateMenuScan}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#e4b566]/15 text-[#f3cd82] border border-[#e4b566]/30 text-xs font-medium hover:bg-[#e4b566]/25 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Simulate Menu Scan Import
            </button>
          </div>

          {scanResult && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {scanResult}
              </span>
              <button onClick={() => setScanResult(null)} className="text-emerald-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 mb-5">
            {["ALL", "vegan", "vegetarian", "jain", "gluten-free", "spicy", "chef-special"].map((tag) => (
              <button
                key={tag}
                onClick={() => setDietFilter(tag)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition cursor-pointer ${dietFilter === tag
                    ? "gold-btn"
                    : "bg-[#1d1813] text-[#bfb3a2] border border-[#e4b566]/15 hover:border-[#e4b566]/40"
                  }`}
              >
                {tag === "ALL" ? "All Dishes" : tag}
              </button>
            ))}
            <button
              onClick={() => setBudgetMax(budgetMax === 500 ? 2000 : 500)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                budgetMax === 500
                  ? "gold-btn"
                  : "bg-[#1d1813] text-[#bfb3a2] border border-[#e4b566]/15 hover:border-[#e4b566]/40"
              }`}
            >
              Under ₹500
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl p-4 flex flex-col justify-between border transition ${item.isAvailable
                    ? "bg-[#14110e] border-[#e4b566]/18 hover:border-[#e4b566]/40"
                    : "bg-[#0e0c0a] border-[#e4b566]/10 opacity-55"
                  }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{item.imageEmoji}</span>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-medium text-[#f5efe6] text-sm">{item.name}</h3>
                          {item.orderCount >= 120 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#f3cd82] text-[10px] font-semibold">
                              Popular
                            </span>
                          )}
                          {item.dietaryTags.includes("chef-special") && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                              Chef&apos;s Pick
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#8e8270]">{item.category}</span>
                      </div>
                    </div>
                    <span className="font-semibold text-[#f3cd82] text-sm">
                      ₹{(item.priceCents / 100).toFixed(0)}
                    </span>
                  </div>
                  <p className="text-xs text-[#a89b88] mt-2">{item.description}</p>
                  {item.dietaryTags && (
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {item.dietaryTags.split(",").map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-[#e4b566]/10 border border-[#e4b566]/20 text-[#e4b566] text-[10px] font-medium"
                        >
                          {t.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#e4b566]/10">
                  <button
                    onClick={() => toggleAvailability(item)}
                    className="text-xs text-[#8e8270] hover:text-[#e4b566] underline cursor-pointer"
                  >
                    {item.isAvailable ? "Mark Sold Out" : "Mark Available"}
                  </button>
                  <div className="flex items-center gap-2">
                    {cart[item.id] ? (
                      <div className="flex items-center gap-1.5 bg-[#1e1913] border border-[#e4b566]/30 rounded-lg px-2 py-1">
                        <button
                          onClick={() =>
                            setCart((c) => ({ ...c, [item.id]: Math.max(0, (c[item.id] || 0) - 1) }))
                          }
                          className="p-0.5 text-[#f3cd82] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-semibold w-4 text-center text-[#f5efe6]">
                          {cart[item.id]}
                        </span>
                        <button
                          onClick={() => setCart((c) => ({ ...c, [item.id]: (c[item.id] || 0) + 1 }))}
                          className="p-0.5 text-[#f3cd82] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        disabled={!item.isAvailable}
                        onClick={() => setCart((c) => ({ ...c, [item.id]: 1 }))}
                        className="px-3 py-1.5 rounded-lg gold-btn text-xs disabled:opacity-40 cursor-pointer"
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

      {/* Right Col: QR Code + Cart */}
      <div className="space-y-5">
        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <QrCode className="w-5 h-5 text-[#e4b566]" />
            <h3 className="font-semibold text-[#f5efe6]">Table QR Generator</h3>
          </div>
          <select
            value={selectedTable?.id ?? ""}
            onChange={(e) => setSelectedTable(tables.find((t) => t.id === e.target.value) ?? null)}
            className="w-full rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] px-3 py-2 text-sm mb-4"
          >
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} ({t.capacity} seats) — {t.scansCount} scans
              </option>
            ))}
          </select>
          {qrDataUrl && (
            <div className="flex flex-col items-center p-4 bg-[#1a1510] rounded-xl border border-[#e4b566]/25">
              <img src={qrDataUrl} alt="Table QR Code" className="w-40 h-40 rounded-lg" />
              <span className="text-xs text-[#e4b566] mt-2 font-mono">{activeTable?.qrToken}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={() =>
                setWaiterAlert(`Waiter notified for ${activeTable?.label ?? "Table"}!`)
              }
              className="px-2.5 py-2 rounded-xl bg-[#1a1510] border border-[#e4b566]/25 text-[#f3cd82] text-xs font-medium hover:bg-[#241d15] cursor-pointer"
            >
              Call Waiter
            </button>
            <button
              onClick={() =>
                setWaiterAlert(`Bill requested for ${activeTable?.label ?? "Table"} (UPI ready).`)
              }
              className="px-2.5 py-2 rounded-xl bg-[#1a1510] border border-[#e4b566]/25 text-[#f3cd82] text-xs font-medium hover:bg-[#241d15] cursor-pointer"
            >
              Request Bill
            </button>
          </div>
          {waiterAlert && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
              {waiterAlert}
            </div>
          )}
        </div>

        <div className="gold-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#e4b566]" />
              <h3 className="font-semibold text-[#f5efe6]">Guest Order Cart</h3>
            </div>
            <div className="flex rounded-lg bg-[#1a1510] border border-[#e4b566]/20 p-0.5 text-xs">
              <button
                onClick={() => setOrderType("DINE_IN_QR")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${orderType === "DINE_IN_QR" ? "gold-btn" : "text-[#a89b88]"
                  }`}
              >
                Dine-In QR
              </button>
              <button
                onClick={() => setOrderType("TAKEAWAY")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${orderType === "TAKEAWAY" ? "gold-btn" : "text-[#a89b88]"
                  }`}
              >
                Takeaway
              </button>
            </div>
          </div>

          {cartItems.length === 0 ? (
            <p className="text-sm text-[#8e8270] py-6 text-center">
              Add dishes from the menu to simulate a QR or takeaway order.
            </p>
          ) : (
            <div className="space-y-3">
              {cartItems.map((i) => (
                <div key={i.id} className="flex items-center justify-between text-sm">
                  <span className="text-[#dcd2c3]">
                    {i.qty}× {i.name}
                  </span>
                  <span className="font-medium text-[#f3cd82]">
                    ₹{((i.priceCents * i.qty) / 100).toFixed(0)}
                  </span>
                </div>
              ))}
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Kitchen notes (e.g. no peanuts, extra spicy)"
                className="w-full rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-2 text-xs"
              />
              <div className="pt-3 border-t border-[#e4b566]/15 flex items-center justify-between font-semibold text-[#f5efe6]">
                <span>Total</span>
                <span className="text-[#f3cd82]">
                  ₹{(totalCents / 100).toFixed(0)}
                  {splitWays > 1 && (
                    <span className="text-xs text-[#a89b88] ml-1.5">
                      (₹{(totalCents / 100 / splitWays).toFixed(0)} × {splitWays})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#a89b88]">
                <span>Split Bill:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((w) => (
                    <button
                      key={w}
                      onClick={() => setSplitWays(w)}
                      className={`px-2 py-0.5 rounded-md cursor-pointer ${
                        splitWays === w ? "gold-btn" : "bg-[#1a1510] text-[#bfb3a2]"
                      }`}
                    >
                      {w === 1 ? "Full" : `÷${w}`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  disabled={submitting}
                  onClick={() => placeOrder(true)}
                  className="px-3 py-2.5 rounded-xl gold-btn text-xs cursor-pointer"
                >
                  Pay via UPI
                </button>
                <button
                  disabled={submitting}
                  onClick={() => placeOrder(false)}
                  className="px-3 py-2.5 rounded-xl bg-[#1e1913] border border-[#e4b566]/35 text-[#f3cd82] text-xs font-semibold hover:bg-[#2a2219] transition cursor-pointer"
                >
                  Send Pay Link
                </button>
              </div>
            </div>
          )}

          {lastOrderMsg && (
            <div className="mt-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
              {lastOrderMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
