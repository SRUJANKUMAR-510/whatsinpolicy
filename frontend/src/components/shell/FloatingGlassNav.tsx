"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Sun,
  Moon,
  Lock,
  Wifi,
  Menu,
  X,
  Languages,
  Glasses,
} from "lucide-react";
import { useAppShell } from "./AppContext";
import { WhatsInPolicyLogo } from "./WhatsInPolicyLogo";

export function FloatingGlassNav() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer on ESC before global navigation runs
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [mobileOpen]);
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
    { label: t.nav.publicSchemes, href: "/tools/schemes" },
    { label: t.nav.rulingsDisputes, href: "/tools/legal" },
  ];

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    });
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 pb-1.5 pt-2.5 sm:px-5">
      <div className="apple-glass mx-auto flex max-w-[1440px] items-center justify-between gap-2 rounded-full border border-hairline px-3 py-2 shadow-pill sm:px-4">
        {/* Brand + Desktop Links */}
        <div className="flex min-w-0 items-center gap-2 2xl:gap-4">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex shrink-0 items-center transition hover:opacity-90"
            aria-label="WhatsInPolicy Home"
          >
            <WhatsInPolicyLogo size={32} showWordmark />
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex">
            {navLinks.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition duration-150 ease-editorial 2xl:px-3 2xl:text-[13px] ${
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

        {/* Right Controls: Search + EN/हिंदी + Privacy Mode + Accessibility Icon + Radial Theme + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-full border border-hairline bg-elevated/85 px-2.5 text-xs text-muted transition duration-150 hover:border-sage/40 hover:text-ink sm:px-3"
            title={
              lang === "hi"
                ? "प्लान, बीमा कंपनियाँ, सरकारी योजनाएँ और कोर्ट फैसले खोजें (Ctrl K)"
                : "Search plans, insurers, public schemes & court rulings (Ctrl K)"
            }
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">{t.nav.search}</span>
            <kbd className="hidden rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-subtle 2xl:inline">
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
            className={`hidden h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition md:flex ${
              airGappedMode
                ? "border-verdict-green/40 bg-verdict-green/10 text-verdict-green"
                : "border-hairline bg-elevated/80 text-muted hover:text-ink"
            }`}
            title={
              lang === "hi"
                ? "0-बाइट लोकल ब्राउज़र मोड या लाइव मोड बदलें"
                : "Switch between 0-Byte Local Browser Mode and Live Mode"
            }
          >
            {airGappedMode ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">{t.nav.localMode}</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-verdict-green" />
                <span className="hidden 2xl:inline">{t.nav.liveMode}</span>
              </>
            )}
          </button>

          {/* Easy-Read / Senior-Friendly Mode Button (Reading Glasses Icon) */}
          <button
            type="button"
            onClick={toggleSeniorMode}
            className={`hidden h-9 w-9 items-center justify-center rounded-full border transition sm:inline-flex ${
              seniorMode
                ? "border-sage bg-sage/15 text-sage"
                : "border-hairline bg-elevated/85 text-muted hover:border-sage/50 hover:text-ink"
            }`}
            title={t.nav.accessibilityTitle}
            aria-label={t.nav.accessibilityTitle}
            aria-pressed={seniorMode}
          >
            <Glasses className="h-4 w-4" />
          </button>

          {/* Radial Light-Beam Theme Button */}
          <button
            type="button"
            onClick={handleThemeClick}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated/90 text-muted transition hover:border-copper/60 hover:text-ink"
            title={
              theme === "light"
                ? lang === "hi"
                  ? "डार्क मोड चालू करें"
                  : "Switch to Warm Obsidian Dark Mode"
                : lang === "hi"
                ? "लाइट मोड चालू करें"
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

          {/* Mobile / Tablet / Compact-Desktop Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated/90 text-ink xl:hidden"
            aria-label={t.nav.menu}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="apple-glass wf-fade mx-auto mt-2 max-w-[1440px] rounded-3xl border border-hairline p-4 shadow-pill xl:hidden">
          <nav className="grid gap-1.5 sm:grid-cols-2">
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
              {airGappedMode ? (
                <Lock className="h-3.5 w-3.5 text-verdict-green" />
              ) : (
                <Wifi className="h-3.5 w-3.5 text-verdict-green" />
              )}
              {airGappedMode ? t.nav.localMode : t.nav.liveMode}
            </button>
            <button
              type="button"
              onClick={toggleSeniorMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                seniorMode
                  ? "border-sage bg-sage/15 text-sage"
                  : "border-hairline bg-elevated text-ink"
              }`}
            >
              <Glasses className="h-3.5 w-3.5" />
              {lang === "hi" ? "बड़ा व शांत दृश्य मोड" : "Easy Read Mode"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
