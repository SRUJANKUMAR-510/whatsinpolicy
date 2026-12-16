import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/shell/AppContext";
import { FloatingGlassNav } from "@/components/shell/FloatingGlassNav";
import { SpotlightModal } from "@/components/shell/SpotlightModal";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://whatsinpolicy.in";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "WhatsInPolicy.in — India's Zero-Login, 0-Spam Insurance Truth Engine",
    template: "%s | WhatsInPolicy.in",
  },
  description:
    "No login, no phone number, zero insurer commissions, and 0 spam calls guaranteed. Compare 10+ IRDAI insurers by real underwriting needs, scan existing policies locally in your browser, and check 20+ Supreme Court rulings & 30+ public schemes.",
  keywords: [
    "Indian insurance comparison without phone number",
    "IRDAI claim settlement ratio amount vs count",
    "health insurance policy scanner India",
    "room rent proportionate deduction calculator",
    "Supreme Court insurance rulings India",
    "Insurance Ombudsman Bima Lokpal India",
    "Ayushman Bharat state schemes PLI RPLI",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "WhatsInPolicy.in",
    title: "WhatsInPolicy.in — Read Every Indian Insurance Policy Without the Fine-Print Trap",
    description:
      "No Login · No Phone Number · Zero Insurer Commission · 0 Spam Calls & Emails Guaranteed.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WhatsInPolicy.in — India's Zero-Login Insurance Truth Engine",
    description:
      "Compare 10+ IRDAI insurers, scan existing policies locally, and back disputes with Supreme Court precedents—0 spam calls guaranteed.",
  },
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased selection:bg-sage/20">
        <AppProvider>
          <FloatingGlassNav />
          <SpotlightModal />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
