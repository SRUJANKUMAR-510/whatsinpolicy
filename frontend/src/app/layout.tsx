import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/shell/AppContext";
import { FloatingGlassNav } from "@/components/shell/FloatingGlassNav";
import { SpotlightModal } from "@/components/shell/SpotlightModal";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://whatsinpolicy.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#111110" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "WhatsInPolicy — India's Zero-Login, 0-Spam Insurance Truth Engine",
    template: "%s | WhatsInPolicy",
  },
  description:
    "Compare Indian health, term life, motor, EV, travel, home & jewellery insurance without phone number or spam calls. Scan existing policies locally, inspect IRDAI Claim Settlement Ratio (Count vs Amount Paid), explore Central/State/LIC/India Post/PPP schemes, and check Supreme Court rulings.",
  applicationName: "WhatsInPolicy",
  authors: [{ name: "WhatsInPolicy" }],
  creator: "WhatsInPolicy",
  publisher: "WhatsInPolicy",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  keywords: [
    "WhatsInPolicy",
    "compare health insurance India without phone number",
    "buy term insurance India no spam calls",
    "IRDAI claim settlement ratio amount vs count",
    "Indian insurance policy scanner",
    "room rent proportionate deduction calculator India",
    "LIC endowment IRR calculator",
    "motor insurance flood hydrostatic lock India",
    "Bharat Griha Raksha home insurance calculator",
    "Ayushman Bharat state health schemes India",
    "India Post PLI RPLI schemes",
    "Supreme Court insurance rulings India",
    "Insurance Ombudsman Bima Lokpal India",
    "corporate GHI super top up calculator",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "WhatsInPolicy",
    title: "WhatsInPolicy — Read Every Indian Insurance Policy Without the Fine-Print Trap",
    description:
      "No Login · No Phone Number · Zero Insurer Commission · 0 Spam Calls & Emails Guaranteed. Compare IRDAI insurers, scan existing policies locally & verify Supreme Court rulings.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WhatsInPolicy — India's Zero-Login, 0-Spam Insurance Truth Engine",
    description:
      "Compare Indian insurers without phone OTP spam, scan existing policies locally, explore Central/State/LIC/Post/PPP schemes & check Supreme Court rulings.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "WhatsInPolicy",
  },
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "WhatsInPolicy",
    alternateName: ["WhatsInPolicy India", "Whats In Policy"],
    url: SITE_URL,
    inLanguage: ["en-IN", "hi-IN"],
    description:
      "India's independent zero-login, 0-spam insurance comparison, policy X-Ray scanner, rupee claim simulator, public schemes directory, and Supreme Court ruling explorer.",
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "WhatsInPolicy",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web, iOS, Android, Windows, macOS",
    url: SITE_URL,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    featureList: [
      "Compare IRDAI-licensed Indian insurers without phone number or spam calls",
      "Existing Policy X-Ray with local browser personal-ID masking",
      "6 interactive rupee calculators (Room-Rent Cut, Motor Flood Lock, LIC IRR, Office GHI, Term HLV, Home BGR)",
      "IRDAI NL-37 & L-39 insurer Count CSR vs Amount Paid analytics",
      "Central Govt, State Govt, LIC, India Post (PLI/RPLI) & PPP public schemes directory",
      "Supreme Court, High Court & NCDRC insurance rulings and 3-tier Ombudsman dispute drafter",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How can WhatsInPolicy guarantee 0 telemarketing calls and 0 spam emails?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "WhatsInPolicy never asks for your mobile number, email, or login, accepts zero insurer commissions, masks personal details locally in your browser, and links directly to bare official insurer websites with no tracking parameters.",
        },
      },
      {
        "@type": "Question",
        name: "Why do salaried employees with employer health insurance still need WhatsInPolicy?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Corporate Group Health Insurance ends when you switch jobs, retire, or face a layoff, and often has hidden room-rent limits or parental co-pays. WhatsInPolicy audits HR benefits and helps plan an independent personal base policy or aggregate Super Top-Up.",
        },
      },
      {
        "@type": "Question",
        name: "Does my policy PDF stay private under India's DPDP Act?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Personal identifiers (Name, Aadhaar, PAN, Mobile, Email, Policy Number, Vehicle Number) are masked locally inside your browser before scanning, and all Decision and Policy Report PDFs are generated 100% inside your browser.",
        },
      },
    ],
  },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${plusJakarta.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-[100dvh] bg-canvas font-sans text-ink antialiased selection:bg-sage/20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <AppProvider>
          <FloatingGlassNav />
          <SpotlightModal />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
