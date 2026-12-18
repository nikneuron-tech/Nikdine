import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nikdine — AI Restaurant OS, QR Ordering, WhatsApp Receptionist & Growth",
  description:
    "Full-stack restaurant platform covering QR ordering, table bookings, AI receptionist, WhatsApp Cloud chatbot, loyalty, and analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans">{children}</body>
    </html>
  );
}
