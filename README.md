# Nikdine — AI Restaurant OS

Full-stack Next.js (TypeScript) + Tailwind CSS + Prisma (SQLite) platform implementing the Nikdine Product Roadmap across Phases 1–4:

- **Phase 1–2 (Core, QR Menu & Ordering)**: Live floor & table status, per-table QR code generator, dietary-filtered digital menu, dine-in QR & takeaway cart with payment links, and simulated Menu Scan OCR import.
- **Phase 3 (WhatsApp Chatbot & AI Receptionist)**: Official WhatsApp Business Cloud API webhook (`/api/whatsapp/webhook`), interactive WhatsApp & Web Widget simulators, deterministic live tool-calling (`check_availability`, `create_booking`, `get_menu`, `get_hours`, `escalate_to_human`), returning-guest memory, guardrails, conversation review, and FAQ editor.
- **Phase 4 (Loyalty, Marketing, Analytics & Integrations)**: Loyalty points/stamps/referrals, live WhatsApp waitlist, 30-day win-back & festival campaign builder, private party/event bookings with deposits, post-visit feedback routing (Google Review vs. Private Feedback) with recurring complaint alerts, dish & QR scan analytics, POS/aggregator integrations, webhooks, and Public REST API (`/api/public/v1/restaurant`).

## Getting Started

```bash
cp .env.example .env
npm install
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the SQLite database auto-seeds on first load.
