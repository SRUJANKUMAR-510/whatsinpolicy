"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home, ShieldCheck } from "lucide-react";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log cleanly to local browser console without transmitting user data externally
    console.error("WhatsInPolicy client recovery boundary caught:", error?.message || error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-2xl items-center justify-center px-4 py-14 sm:px-6">
      <div className="paper-grain bento-card w-full rounded-3xl bg-surface p-7 text-center sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-verdict-amber/30 bg-verdict-amber/10 text-verdict-amber">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-ink">
          Something paused unexpectedly.
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-muted">
          Your browser hit a temporary display glitch. Nothing personal was sent or stored—click{" "}
          <strong className="text-ink">Try Again</strong> to resume cleanly.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-canvas transition hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4 text-copper" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-6 py-2.5 text-sm font-semibold text-ink transition hover:border-sage/50 hover:text-sage"
          >
            <Home className="h-4 w-4 text-sage" />
            Return Home
          </Link>
        </div>

        <div className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-sage/25 bg-sage/10 px-3.5 py-1.5 text-xs font-medium text-sage">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Zero Login · Zero Personal Data Stored · Safe to Retry</span>
        </div>
      </div>
    </main>
  );
}
