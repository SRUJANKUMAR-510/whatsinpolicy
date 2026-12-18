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
  ArrowRight,
  Download,
  ShieldCheck,
  FileSearch,
  Calculator,
  Building2,
  Landmark,
  Scale,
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

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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
    triggerInstallPWA,
  } = useAppShell();

  const navLinks = [
    { label: t.nav.compareBuy, href: "/tools/recommend", icon: ShieldCheck },
    { label: t.nav.policyXray, href: "/tools/xray", icon: FileSearch },
    { label: t.nav.simulators, href: "/tools/simulators", icon: Calculator },
    { label: t.nav.insurers, href: "/tools/insurers", icon: Building2 },
    { label: t.nav.publicSchemes, href: "/tools/schemes", icon: Landmark },
    { label: t.nav.rulingsDisputes, href: "/tools/legal", icon: Scale },
  ];

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    });
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 pb-1.5 pt-2.5 sm:px-5 sm:pt-3">
      <div className="apple-glass mx-auto flex max-w-[1440px] items-center justify-between gap-2 rounded-full border border-hairline px-3 py-1.5 shadow-pill sm:px-4 sm:py-2">
        {/* Brand + Desktop Links */}
        <div className="flex min-w-0 items-center gap-2 2xl:gap-4">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex shrink-0 items-center transition hover:opacity-90"
            aria-label="WhatsInPolicy Home"
          >
            <WhatsInPolicyLogo size={28} showWordmark />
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

        {/* Right Controls: Spacious on Mobile (Zero Logo Overlap!), Full Controls on sm+ */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* Search button: visible on sm+ top bar, and prominently inside the mobile drawer */}
          <button
            type="button"
            onClick={() => setSpotlightOpen(true)}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-hairline bg-elevated/85 px-3 text-xs text-muted transition duration-150 hover:border-sage/40 hover:text-ink sm:flex"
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

          {/* EN <-> हिंदी Switcher */}
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-hairline bg-elevated/85 px-2.5 text-[11.5px] font-semibold text-ink transition hover:border-sage/50 hover:text-sage sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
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

          {/* Easy-Read / Senior-Friendly Mode Button */}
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
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-elevated/90 text-muted transition hover:border-copper/60 hover:text-ink sm:h-9 sm:w-9"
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
              <Sun className="h-3.5 w-3.5 text-copper sm:h-4 sm:w-4" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-ink sm:h-4 sm:w-4" />
            )}
          </button>

          {/* Mobile / Tablet Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline bg-ink text-canvas transition hover:opacity-90 sm:h-9 sm:w-9 xl:hidden"
            aria-label={t.nav.menu}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Smooth Unified Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="apple-glass wf-fade mx-auto mt-2 max-w-[1440px] rounded-3xl border border-hairline p-4 shadow-pill xl:hidden">
          {/* Quick Spotlight Search Trigger */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setSpotlightOpen(true);
            }}
            className="mb-3 flex w-full items-center gap-2.5 rounded-2xl border border-hairline bg-elevated/95 px-3.5 py-2.5 text-left text-xs font-medium text-muted transition hover:border-sage/40 hover:text-ink"
          >
            <Search className="h-4 w-4 shrink-0 text-sage" />
            <span className="truncate">
              {lang === "hi"
                ? "प्लान, बीमा कंपनी, सरकारी योजना या कोर्ट फैसला खोजें..."
                : "Search plans, insurers, govt schemes or court rulings..."}
            </span>
          </button>

          <nav className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-ink text-canvas"
                      : "bg-elevated/85 text-ink hover:bg-hoverwash"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-copper" : "text-sage"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-xs opacity-60">→</span>
                </Link>
              );
            })}
          </nav>

          {/* Compact Utility Controls */}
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
              {lang === "hi" ? "बड़ा व शांत दृश्य" : "Easy Read"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                triggerInstallPWA();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-ink"
            >
              <Download className="h-3.5 w-3.5 text-sage" />
              {t.nav.installApp}
            </button>
          </div>

          {/* Primary Action Pill */}
          <Link
            href="/tools/recommend?category=health"
            onClick={() => setMobileOpen(false)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:opacity-95"
          >
            <span>{t.hero.ctaCompare}</span>
            <ArrowRight className="h-4 w-4 text-copper" />
          </Link>
        </div>
      )}
    </header>
  );
}
