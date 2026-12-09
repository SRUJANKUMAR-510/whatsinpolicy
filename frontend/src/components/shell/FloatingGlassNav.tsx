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
  { label: "Compare & Buy", href: "/tools/recommend" },
  { label: "Policy X-Ray", href: "/tools/xray" },
  { label: "₹ Simulators", href: "/tools/simulators" },
  { label: "Indian Insurers", href: "/tools/insurers" },
  { label: "Rulings & Schemes", href: "/tools/legal" },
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
    <header className="sticky top-0 z-40 px-3 pt-2.5 pb-1.5 sm:px-6">
      <div className="apple-glass mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 rounded-full border border-hairline px-3.5 py-2 shadow-pill">
        {/* Brand */}
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-ink transition hover:text-sage"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-elevated text-sage shadow-specular">
              <Shield className="h-3.5 w-3.5" />
            </span>
            <span className="font-serif text-[17px] font-medium tracking-tight">
              WhatsInPolicy<span className="text-sage">.in</span>
            </span>
          </Link>

          {/* Editorial Pill Navigation */}
          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition duration-150 ease-editorial ${
                    active
                      ? "bg-ink text-canvas"
                      : "text-muted hover:bg-hoverwash hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls: Spotlight Ctrl+K + Privacy Mode + Senior Aa + Theme */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setSpotlightOpen(true)}
            className="flex items-center gap-2 rounded-full border border-hairline bg-elevated/85 px-3 py-1.5 text-xs text-muted transition duration-150 hover:border-sage/40 hover:text-ink"
            title="Search plans, insurers, rulings & schemes (Ctrl K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-subtle md:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            onClick={toggleAirGappedMode}
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition sm:flex ${
              airGappedMode
                ? "border-verdict-green/40 bg-verdict-green/10 text-verdict-green"
                : "border-hairline bg-elevated/80 text-muted hover:text-ink"
            }`}
            title="Toggle 100% Air-Gapped Browser-Only Mode (0 network bytes) vs Live FastAPI + SQLite DB Mode"
          >
            {airGappedMode ? (
              <>
                <Lock className="h-3 w-3" />
                <span>0-Byte Local</span>
              </>
            ) : (
              <>
                <Wifi className="h-3 w-3 text-verdict-green" />
                <span>Live Engine</span>
              </>
            )}
          </button>

          <button
            onClick={toggleSeniorMode}
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              seniorMode
                ? "border-sage bg-sage/15 text-sage"
                : "border-hairline bg-elevated/80 text-muted hover:text-ink"
            }`}
            title="Senior / Calm Accessibility Mode (Larger text & reduced motion)"
          >
            Aa
          </button>

          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-elevated/85 text-muted transition hover:border-sage/40 hover:text-ink"
            title={
              theme === "light"
                ? "Switch to Warm Obsidian Dark Mode"
                : "Switch to Editorial Paper Daylight Mode"
            }
            aria-label="Switch Dark or Light Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-copper" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-ink" />
            )}
          </button>

          <Link
            href="/tools/recommend"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-elevated/85 text-muted hover:text-ink lg:hidden"
            title="Open Compare & Buy Workspace"
          >
            <LayoutGrid className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
