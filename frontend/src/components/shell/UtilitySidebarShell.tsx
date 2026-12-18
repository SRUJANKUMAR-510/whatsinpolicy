"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Home,
  HeartPulse,
  ShieldCheck,
  Car,
  Plane,
  Gem,
  FileSearch,
  Calculator,
  Building2,
  Landmark,
  Scale,
  Download,
  Megaphone,
  HeartHandshake,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
} from "lucide-react";
import { useAppShell } from "./AppContext";

export function UtilitySidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCat = searchParams?.get("category") || "";
  const [collapsed, setCollapsed] = useState(false);
  const activeMobilePillRef = useRef<HTMLAnchorElement | null>(null);
  const { sessionHistory, wipeSession, triggerInstallPWA, setInfoModal, t, lang } = useAppShell();

  // Keep active tool pill centered & visible in the mobile quick-nav rail
  useEffect(() => {
    activeMobilePillRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [pathname]);

  const categoryLinks = [
    { label: t.nav.catHealth, cat: "health", icon: HeartPulse },
    { label: t.nav.catTerm, cat: "term_life", icon: ShieldCheck },
    { label: t.nav.catMotor, cat: "motor", icon: Car },
    { label: t.nav.catTravel, cat: "travel", icon: Plane },
    { label: t.nav.catHome, cat: "home", icon: Home },
    { label: t.nav.catJewellery, cat: "jewellery", icon: Gem },
  ];

  const engineLinks = [
    { label: t.nav.policyXray, href: "/tools/xray", icon: FileSearch },
    { label: t.nav.simulators, href: "/tools/simulators", icon: Calculator },
    { label: t.nav.insurers, href: "/tools/insurers", icon: Building2 },
    { label: t.nav.publicSchemes, href: "/tools/schemes", icon: Landmark },
    { label: t.nav.rulingsDisputes, href: "/tools/legal", icon: Scale },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-[1440px]">
      {/* Desktop Collapsible Editorial Left Rail */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-hairline bg-surface/75 transition-all duration-200 md:flex ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="space-y-5 p-3">
          <div className="flex items-center justify-between px-2 pt-1">
            {!collapsed && <span className="editorial-eyebrow">{t.nav.workspace}</span>}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1.5 text-muted transition hover:bg-hoverwash hover:text-ink"
              title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="space-y-1">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
            >
              <Home className="h-4 w-4 shrink-0 text-sage" />
              {!collapsed && <span>{t.nav.landingOverview}</span>}
            </Link>
          </div>

          <div>
            {!collapsed && <div className="editorial-eyebrow mb-2 px-3">{t.nav.compareBuy}</div>}
            <div className="space-y-0.5">
              {categoryLinks.map((c) => {
                const Icon = c.icon;
                const isActive = pathname === "/tools/recommend" && activeCat === c.cat;
                return (
                  <Link
                    key={c.cat}
                    href={`/tools/recommend?category=${c.cat}`}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition duration-150 ease-editorial ${
                      isActive
                        ? "bg-elevated text-sage shadow-specular ring-1 ring-sage/25"
                        : "text-muted hover:bg-hoverwash hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{c.label}</span>}
                    </span>
                    {!collapsed && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-subtle" />}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            {!collapsed && <div className="editorial-eyebrow mb-2 px-3">{t.nav.truthEngines}</div>}
            <div className="space-y-0.5">
              {engineLinks.map((e) => {
                const Icon = e.icon;
                const active = pathname === e.href;
                return (
                  <Link
                    key={e.href}
                    href={e.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition duration-150 ease-editorial ${
                      active
                        ? "bg-elevated text-sage shadow-specular ring-1 ring-sage/25"
                        : "text-muted hover:bg-hoverwash hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-sage" />
                    {!collapsed && <span className="truncate">{e.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          {!collapsed && sessionHistory.length > 0 && (
            <div className="rounded-2xl border border-hairline bg-elevated/80 p-3">
              <div className="flex items-center justify-between">
                <span className="editorial-eyebrow">
                  {lang === "hi" ? `हालिया सत्र (${sessionHistory.length})` : `Recent Session (${sessionHistory.length})`}
                </span>
                <button
                  type="button"
                  onClick={wipeSession}
                  className="flex items-center gap-1 text-[11px] font-medium text-verdict-red hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  {lang === "hi" ? "हटाएं" : "Wipe"}
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {sessionHistory.slice(0, 3).map((h) => (
                  <Link
                    key={h.id}
                    href={h.href}
                    className="block truncate text-xs text-muted hover:text-sage"
                  >
                    • {h.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1 border-t border-hairline p-3">
          <button
            type="button"
            onClick={triggerInstallPWA}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
          >
            <Download className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.installApp}</span>}
          </button>
          <button
            type="button"
            onClick={() => setInfoModal("sponsor")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
          >
            <Megaphone className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.sponsorSlot}</span>}
          </button>
          <button
            type="button"
            onClick={() => setInfoModal("donate")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-semibold text-copper transition hover:bg-hoverwash"
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.donateFree}</span>}
          </button>
        </div>
      </aside>

      {/* Main Tool Canvas (Full Responsive Mobile + Tablet + Desktop) */}
      <main className="min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-5 lg:px-8">
        {/* Auto-Centering Horizontal Quick-Nav Rail on Mobile (< md) with Scroll Fade Hint */}
        <div className="relative mb-4 md:hidden">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1.5 pr-8">
            <Link
              ref={pathname === "/tools/recommend" ? activeMobilePillRef : null}
              href="/tools/recommend?category=health"
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                pathname === "/tools/recommend"
                  ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                  : "border-sage/30 bg-sage/[0.06] text-sage"
              }`}
            >
              {t.nav.compareBuy}
            </Link>
            {engineLinks.map((e) => {
              const isActive = pathname === e.href;
              return (
                <Link
                  key={e.href}
                  ref={isActive ? activeMobilePillRef : null}
                  href={e.href}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                      : "border-sage/30 bg-sage/[0.06] text-sage"
                  }`}
                >
                  {e.label}
                </Link>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-canvas via-canvas/70 to-transparent"
          />
        </div>
        {children}
      </main>
    </div>
  );
}
