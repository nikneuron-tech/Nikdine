import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nikdine Bistro & Kitchen — AI Restaurant OS",
  description:
    "A perfect blend of taste, ambiance, and technology. QR ordering, AI receptionist, WhatsApp Cloud chatbot, loyalty, and analytics.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full bg-[#090807] text-[#f5efe6] font-sans selection:bg-[#e4b566]/30 selection:text-[#f8dfb0]">
        {children}
      </body>
    </html>
  );
}
