import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/shell/AppContext";
import { FloatingGlassNav } from "@/components/shell/FloatingGlassNav";
import { SpotlightModal } from "@/components/shell/SpotlightModal";

export const metadata: Metadata = {
  title: "WhatsInPolicy.in — India's Zero-Login Insurance Truth Engine",
  description:
    "Audit hidden clauses locally in your browser, compare 10+ distinct IRDAI insurers per category with Count vs Amount CSR analytics, and simulate exact rupee claims with zero login and zero spam calls.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased selection:bg-accent/25">
        <AppProvider>
          <FloatingGlassNav />
          <SpotlightModal />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
