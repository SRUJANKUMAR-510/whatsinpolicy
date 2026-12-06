"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  Search,
  Sun,
  Moon,
  Lock,
  Wifi,
  LayoutGrid,
} from "lucide-react";
import { useAppShell } from "./AppContext";

const NAV_LINKS = [
  { label: "Buy & Compare", href: "/tools/recommend" },
  { label: "Policy X-Ray", href: "/tools/xray" },
  { label: "₹ Simulators", href: "/tools/simulators" },
  { label: "26 Insurers", href: "/tools/insurers" },
  { label: "IRDAI & Rulings", href: "/tools/legal" },
];

export function FloatingGlassNav() {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    seniorMode,
    toggleSeniorMode,
    airGappedMode,
    toggleAirGappedMode,
    setSpotlightOpen,
  } = useAppShell();

  return (
    <header className="apple-glass sticky top-0 z-40 border-b border-hairline">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-ink"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-surface text-copper shadow-specular">
              <Shield className="h-4 w-4" />
            </span>
            <span>
              WhatsInPolicy<span className="text-copper">.in</span>
            </span>
          </Link>

          {/* Apple-style micro global nav links */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-elevated text-ink"
                      : "text-muted hover:bg-elevated/60 hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls: Spotlight Ctrl+K + Privacy Mode + Senior Aa + Theme */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSpotlightOpen(true)}
            className="flex items-center gap-2 rounded-full border border-hairline bg-surface/80 px-3 py-1.5 text-xs text-muted transition hover:border-copper/40 hover:text-ink"
            title="Search plans, insurers, rulings & tools (Ctrl K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search tools & plans</span>
            <kbd className="hidden rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-subtle md:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            onClick={toggleAirGappedMode}
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition sm:flex ${
              airGappedMode
                ? "border-verdict-green/40 bg-verdict-green/10 text-verdict-green"
                : "border-hairline bg-surface/70 text-muted hover:text-ink"
            }`}
            title="Toggle 100% Air-Gapped Browser-Only Mode (0 network bytes) vs Live FastAPI Mode"
          >
            {airGappedMode ? (
              <>
                <Lock className="h-3 w-3" />
                <span>0-Byte Local</span>
              </>
            ) : (
              <>
                <Wifi className="h-3 w-3 text-verdict-green" />
                <span>Redacted Live</span>
              </>
            )}
          </button>

          <button
            onClick={toggleSeniorMode}
            className={`rounded-full border px-2.5 py-1 text-xs font-bold transition ${
              seniorMode
                ? "border-copper bg-copper/15 text-copper"
                : "border-hairline bg-surface/70 text-muted hover:text-ink"
            }`}
            title="Senior / Calm Accessibility Mode (Larger text & reduced motion)"
          >
            Aa
          </button>

          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-surface/70 text-muted transition hover:text-ink"
            title="Switch Dark / Daylight Mode"
            aria-label="Switch Dark or Light Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-copper" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <Link
            href="/tools/recommend"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-surface/70 text-muted hover:text-ink lg:hidden"
            title="Open Tool Workspace"
          >
            <LayoutGrid className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
