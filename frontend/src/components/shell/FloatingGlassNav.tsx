"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  Search,
  Sun,
  Moon,
  Lock,
  Wifi,
  Menu,
  X,
  Languages,
} from "lucide-react";
import { useAppShell } from "./AppContext";

export function FloatingGlassNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    theme,
    toggleTheme,
    lang,
    toggleLang,
    t,
    seniorMode,
    toggleSeniorMode,
    airGappedMode,
    toggleAirGappedMode,
    setSpotlightOpen,
  } = useAppShell();

  const navLinks = [
    { label: t.nav.compareBuy, href: "/tools/recommend" },
    { label: t.nav.policyXray, href: "/tools/xray" },
    { label: t.nav.simulators, href: "/tools/simulators" },
    { label: t.nav.insurers, href: "/tools/insurers" },
    { label: t.nav.rulingsSchemes, href: "/tools/legal" },
  ];

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    });
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 pb-1.5 pt-2.5 sm:px-6">
      <div className="apple-glass mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-full border border-hairline px-3 py-2 shadow-pill sm:px-4">
        {/* Brand + Desktop Links */}
        <div className="flex min-w-0 items-center gap-3 xl:gap-5">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex shrink-0 items-center gap-2 text-ink transition hover:text-sage"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-elevated text-sage shadow-specular">
              <Shield className="h-4 w-4" />
            </span>
            <span className="font-serif text-lg font-medium tracking-tight sm:text-[19px]">
              WhatsInPolicy<span className="text-sage">.in</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition duration-150 ease-editorial ${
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

        {/* Right Controls: Search + EN/हिंदी + Privacy + Aa + Radial Theme + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-elevated/85 px-2.5 text-xs text-muted transition duration-150 hover:border-sage/40 hover:text-ink sm:px-3"
            title="Search plans, insurers, rulings & schemes (Ctrl K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{t.nav.search}</span>
            <kbd className="hidden rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-subtle xl:inline">
              Ctrl K
            </kbd>
          </button>

          {/* Working EN <-> हिंदी Language Switcher */}
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-elevated/85 px-2.5 text-xs font-semibold text-ink transition hover:border-sage/50 hover:text-sage sm:px-3"
            title="Switch Language: English / हिंदी"
            aria-label="Toggle English and Hindi Language"
          >
            <Languages className="h-3.5 w-3.5 text-sage" />
            <span>{lang === "en" ? "हिंदी" : "EN"}</span>
          </button>

          <button
            type="button"
            onClick={toggleAirGappedMode}
            className={`hidden h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition md:flex ${
              airGappedMode
                ? "border-verdict-green/40 bg-verdict-green/10 text-verdict-green"
                : "border-hairline bg-elevated/80 text-muted hover:text-ink"
            }`}
            title="Toggle 0-Byte Local Browser Mode vs Live FastAPI + SQLite DB Engine"
          >
            {airGappedMode ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span>{t.nav.localMode}</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-verdict-green" />
                <span>{t.nav.liveMode}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleSeniorMode}
            className={`hidden h-9 items-center justify-center rounded-full border px-2.5 text-xs font-semibold transition sm:inline-flex ${
              seniorMode
                ? "border-sage bg-sage/15 text-sage"
                : "border-hairline bg-elevated/80 text-muted hover:text-ink"
            }`}
            title="Senior / Calm Accessibility Mode (Larger text & reduced motion)"
          >
            Aa
          </button>

          {/* Radial Light-Beam Theme Button */}
          <button
            type="button"
            onClick={handleThemeClick}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated/90 text-muted transition hover:border-copper/60 hover:text-ink"
            title={
              theme === "light"
                ? "Switch to Warm Obsidian Dark Mode"
                : "Switch to Editorial Paper Daylight Mode"
            }
            aria-label="Switch Dark or Light Theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-copper" />
            ) : (
              <Moon className="h-4 w-4 text-ink" />
            )}
          </button>

          {/* Mobile / Tablet Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated/90 text-ink lg:hidden"
            aria-label={t.nav.menu}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="apple-glass wf-fade mx-auto mt-2 max-w-7xl rounded-3xl border border-hairline p-4 shadow-pill lg:hidden">
          <nav className="grid gap-1.5">
            {navLinks.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-ink text-canvas"
                      : "bg-elevated/80 text-ink hover:bg-hoverwash"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-xs opacity-60">→</span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
            <button
              type="button"
              onClick={toggleAirGappedMode}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-ink"
            >
              {airGappedMode ? <Lock className="h-3.5 w-3.5 text-verdict-green" /> : <Wifi className="h-3.5 w-3.5 text-verdict-green" />}
              {airGappedMode ? t.nav.localMode : t.nav.liveMode}
            </button>
            <button
              type="button"
              onClick={toggleSeniorMode}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                seniorMode
                  ? "border-sage bg-sage/15 text-sage"
                  : "border-hairline bg-elevated text-ink"
              }`}
            >
              Aa · Senior Mode
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
