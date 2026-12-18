# Nikdine — AI Restaurant OS

Full-stack restaurant platform built with **Next.js (TypeScript)**, **Tailwind CSS**, and **Prisma + SQLite**, covering Phases 1–4 of the Nikdine Product Roadmap:

## Features Implemented
- **Phase 1–2 (Core, QR Menu & Ordering)**:
  - Live floor & table status (`T1`–`T8`) with QR code generator (`qrcode`)
  - Interactive digital menu with dietary filters (`vegan`, `vegetarian`, `gluten-free`, `spicy`, `chef-special`)
  - Menu Scan OCR import simulation (>90% accuracy benchmark)
  - Dine-in QR & Takeaway ordering with instant pay or payment link generation
  - Table reservations & no-show tracking
- **Phase 3 (WhatsApp Chatbot & AI Receptionist)**:
  - Tool-calling AI Receptionist (`check_availability`, `create_booking`, `get_menu`, `get_hours`, `escalate_to_human`) backed by live SQLite data
  - Handles messy requests (e.g. *"table for 5 tomorrow around 8, one is vegan"*), returning guest memory (allergies, preferences, usual party size), guardrails, and opt-in/STOP handling
  - Official WhatsApp Business Cloud API webhook (`/api/whatsapp/webhook`) + interactive WhatsApp & Web Widget simulators
  - Owner conversation log review, human handoff resolution, and FAQ editor
- **Phase 4 (Loyalty, Marketing, Analytics & Integrations)**:
  - Loyalty points, stamps, referral codes, and live WhatsApp waitlist
  - 30-day Win-Back & Festival campaign builder with opt-in filtering
  - Private party & event bookings with deposit calculation
  - Analytics dashboard (bookings, covers, no-show rate, repeat rate, AOV, best/worst dishes, viewed-but-rarely-ordered alerts, QR scans per table, daily WhatsApp owner digest)
  - Post-visit feedback auto-routing (`>=4★` → Google Review, `<=3★` → Private Feedback) with recurring complaint alerts
  - Integrations (WhatsApp Cloud, Petpooja POS, UrbanPiper, Google Business, Instagram, Zomato, Swiggy), Webhooks, and Public REST API (`/api/public/v1/restaurant`)

## Quick Start
```bash
npm install
npx prisma db push
npm run dev
```
Open `http://localhost:3000`. The database auto-seeds on first load.
