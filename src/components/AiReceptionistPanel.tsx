"use client";

import React, { useState } from "react";
import {
  Bot,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCheck,
  Wrench,
  BookOpen,
  Plus,
} from "lucide-react";
import type { Conversation, FaqEntry, Guest } from "@/types/nikdine";
import type { ToolCallLog } from "@/lib/ai-receptionist";

interface Props {
  conversations: Conversation[];
  faqs: FaqEntry[];
  guests: Guest[];
  onRefresh: () => void;
}

export default function AiReceptionistPanel({
  conversations,
  faqs,
  guests,
  onRefresh,
}: Props) {
  const [channel, setChannel] = useState<"WHATSAPP" | "WEB_WIDGET">("WHATSAPP");
  const [selectedGuestPhone, setSelectedGuestPhone] = useState<string>(guests[0]?.phone ?? "");
  const [input, setInput] = useState("");
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<
    Array<{ role: string; text: string; tools?: ToolCallLog[]; latencyMs?: number }>
  >([
    {
      role: "assistant",
      text: 'Welcome to Nikdine Bistro & Kitchen! Ask me about tables, vegan/GF menu items, hours, or try: "table for 5 tomorrow around 8, one is vegan".',
    },
  ]);
  const [sending, setSending] = useState(false);

  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  async function sendMessage(textOverride?: string) {
    const msg = (textOverride ?? input).trim();
    if (!msg) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setSending(true);
    try {
      const guest = guests.find((g) => g.phone === selectedGuestPhone);
      const endpoint = channel === "WHATSAPP" ? "/api/whatsapp/webhook" : "/api/ai-receptionist";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          channel,
          guestPhone: selectedGuestPhone || undefined,
          guestName: guest?.name || "Guest",
          from: selectedGuestPhone || "+919800000000",
          name: guest?.name || "WhatsApp Guest",
          conversationId: activeConvId,
        }),
      });
      const data = await res.json();
      const result = channel === "WHATSAPP" ? data.meta : data;
      if (result?.conversationId) setActiveConvId(result.conversationId);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: result?.reply ?? data?.text?.body ?? "Received.",
          tools: result?.toolCalls ?? [],
          latencyMs: result?.latencyMs,
        },
      ]);
      onRefresh();
    } finally {
      setSending(false);
    }
  }

  async function resolveConversation(id: string) {
    await fetch("/api/ai-receptionist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "RESOLVED" }),
    });
    onRefresh();
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    if (!faqQ.trim() || !faqA.trim()) return;
    await fetch("/api/ai-receptionist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "FAQ", question: faqQ, answer: faqA, category: "Owner Custom" }),
    });
    setFaqQ("");
    setFaqA("");
    onRefresh();
  }

  const botResolvedCount = conversations.filter((c) => c.resolvedByBot).length;
  const botResolutionRate =
    conversations.length > 0 ? Math.round((botResolvedCount / conversations.length) * 100) : 100;
  const medianLatency =
    conversations.length > 0
      ? Math.round(conversations.reduce((s, c) => s + c.medianLatencyMs, 0) / conversations.length)
      : 350;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="gold-card rounded-2xl p-4">
          <div className="text-xs text-[#a89b88] font-medium">Bot Resolution Rate (Target ≥70%)</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{botResolutionRate}%</div>
          <div className="text-xs text-[#7c7060] mt-0.5">
            {botResolvedCount} of {conversations.length} chats resolved autonomously
          </div>
        </div>
        <div className="gold-card rounded-2xl p-4">
          <div className="text-xs text-[#a89b88] font-medium">Median Response Time (Target &lt;5s)</div>
          <div className="text-2xl font-bold text-[#f3cd82] mt-1">{medianLatency} ms</div>
          <div className="text-xs text-[#7c7060] mt-0.5">Live tool-call execution against SQLite</div>
        </div>
        <div className="gold-card rounded-2xl p-4">
          <div className="text-xs text-[#a89b88] font-medium">WhatsApp Business Cloud Profile</div>
          <div className="text-lg font-bold text-emerald-400 mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5" /> Verified Business
          </div>
          <div className="text-xs text-[#7c7060] mt-0.5">Opt-in / STOP compliance active</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="gold-card rounded-2xl p-5 flex flex-col h-[580px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e4b566]/15">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#e4b566]" />
              <h3 className="font-semibold text-[#f5efe6]">AI Receptionist & WhatsApp Simulator</h3>
            </div>
            <div className="flex rounded-lg bg-[#1a1510] border border-[#e4b566]/20 p-0.5 text-xs">
              <button
                onClick={() => setChannel("WHATSAPP")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  channel === "WHATSAPP" ? "bg-emerald-600 text-white" : "text-[#a89b88]"
                }`}
              >
                WhatsApp Cloud
              </button>
              <button
                onClick={() => setChannel("WEB_WIDGET")}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  channel === "WEB_WIDGET" ? "gold-btn" : "text-[#a89b88]"
                }`}
              >
                Web Widget
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 py-2.5 border-b border-[#e4b566]/10 text-xs">
            <span className="text-[#a89b88]">Guest Memory:</span>
            <select
              value={selectedGuestPhone}
              onChange={(e) => {
                setSelectedGuestPhone(e.target.value);
                setActiveConvId(undefined);
              }}
              className="rounded-lg border border-[#e4b566]/25 px-2 py-1 bg-[#120f0c] text-[#f5efe6]"
            >
              <option value="">New Anonymous Guest</option>
              {guests.map((g) => (
                <option key={g.id} value={g.phone}>
                  {g.name} ({g.allergies || "No allergies"}, party {g.usualPartySize})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5 py-2.5">
            {[
              "Table for 5 tomorrow around 8, one is vegan",
              "Show me vegan menu items",
              "Do you have valet parking and what are your hours?",
              "Book a 30-person party with a live DJ",
              "Write me a Python script for crypto",
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1 rounded-full bg-[#1a1510] border border-[#e4b566]/20 hover:border-[#e4b566]/50 text-[11px] text-[#dcd2c3] transition cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 py-2 pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                    m.role === "user"
                      ? channel === "WHATSAPP"
                        ? "bg-emerald-700 text-white"
                        : "gold-btn"
                      : "bg-[#1a1510] border border-[#e4b566]/20 text-[#f5efe6]"
                  }`}
                >
                  {m.text}
                </div>
                {m.tools && m.tools.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {m.tools.map((t, ti) => (
                      <span
                        key={ti}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#e4b566]/10 border border-[#e4b566]/25 text-[11px] text-[#f3cd82] font-mono"
                      >
                        <Wrench className="w-3 h-3" />
                        {t.tool}({JSON.stringify(t.args).slice(0, 42)})
                      </span>
                    ))}
                    {m.latencyMs && (
                      <span className="text-[11px] text-[#8e8270] self-center">{m.latencyMs}ms</span>
                    )}
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="text-xs text-[#a89b88]">AI Receptionist thinking...</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="pt-3 border-t border-[#e4b566]/15 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "Yes" to confirm or ask a question...'
              className="flex-1 rounded-xl border border-[#e4b566]/25 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 rounded-xl gold-btn text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>

        <div className="space-y-5">
          <div className="gold-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare className="w-5 h-5 text-[#e4b566]" />
              <h3 className="font-semibold text-[#f5efe6]">Logged Conversations & Handoffs</h3>
            </div>
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {conversations.map((c) => {
                const msgs = JSON.parse(c.messagesJson) as Array<{ role: string; text: string }>;
                const last = msgs[msgs.length - 1];
                return (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-[#e4b566]/15 bg-[#120f0c] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-[#f5efe6]">{c.guestName}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1e1913] text-[#bfb3a2]">
                          {c.channel}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                            c.status === "ESCALATED_HUMAN"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-emerald-500/20 text-emerald-300"
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#8e8270] mt-1 truncate">{last?.text}</p>
                    </div>
                    {c.status === "ESCALATED_HUMAN" && (
                      <button
                        onClick={() => resolveConversation(c.id)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg gold-btn text-xs cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="gold-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-5 h-5 text-[#e4b566]" />
              <h3 className="font-semibold text-[#f5efe6]">Knowledge Base & FAQ Editor</h3>
            </div>
            <div className="space-y-2 max-h-36 overflow-y-auto mb-3">
              {faqs.map((f) => (
                <div key={f.id} className="p-2.5 rounded-xl bg-[#120f0c] border border-[#e4b566]/15 text-xs">
                  <div className="font-semibold text-[#f3cd82]">{f.question}</div>
                  <div className="text-[#bfb3a2] mt-0.5">{f.answer}</div>
                </div>
              ))}
            </div>
            <form onSubmit={addFaq} className="space-y-2">
              <input
                type="text"
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                placeholder="New FAQ question (e.g. Are pets allowed on the patio?)"
                className="w-full rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={faqA}
                  onChange={(e) => setFaqA(e.target.value)}
                  placeholder="Answer for the AI Receptionist"
                  className="flex-1 rounded-xl border border-[#e4b566]/20 bg-[#120f0c] text-[#f5efe6] placeholder:text-[#6f6557] px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl gold-btn text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add FAQ
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
