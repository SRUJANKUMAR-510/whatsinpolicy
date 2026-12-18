"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  FileSearch,
  Landmark,
  Scale,
  Compass,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { WhatsInPolicyLogo } from "@/components/shell/WhatsInPolicyLogo";

export default function NotFoundPage() {
  const { lang, t } = useAppShell();

  const quickLinks = [
    { label: t.nav.compareBuy, href: "/tools/recommend?category=health", icon: ShieldCheck },
    { label: t.nav.policyXray, href: "/tools/xray", icon: FileSearch },
    { label: t.nav.publicSchemes, href: "/tools/schemes", icon: Landmark },
    { label: t.nav.rulingsDisputes, href: "/tools/legal", icon: Scale },
  ];

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-3xl items-center justify-center px-4 py-14 sm:px-6">
      <div className="paper-grain bento-card w-full rounded-3xl bg-surface p-7 text-center sm:p-10">
        <div className="flex justify-center">
          <WhatsInPolicyLogo size={42} showWordmark />
        </div>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-3.5 py-1 font-mono text-xs font-semibold text-sage">
          <Compass className="h-3.5 w-3.5" />
          <span>404 · {lang === "hi" ? "पृष्ठ नहीं मिला" : "Page Not Found"}</span>
        </div>

        <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {lang === "hi"
            ? "यह पृष्ठ उपलब्ध नहीं है या स्थानांतरित हो गया है।"
            : "We couldn't find that page."}
        </h1>
        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-muted">
          {lang === "hi"
            ? "चिंता न करें—नीचे दिए किसी भी मुफ़्त, बिना-लॉगिन बीमा टूल से सीधे अपनी शुरुआत करें।"
            : "No worries—jump directly back to Home or open any of our free, zero-login Indian insurance tools below."}
        </p>

        <div className="mt-7 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas transition hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.nav.landingOverview}
          </Link>
        </div>

        <div className="mt-8 grid gap-2.5 border-t border-hairline pt-6 sm:grid-cols-2">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-center gap-2 rounded-2xl border border-hairline bg-elevated px-4 py-3 text-xs font-semibold text-ink transition hover:border-sage/50 hover:text-sage"
              >
                <Icon className="h-4 w-4 text-sage" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
