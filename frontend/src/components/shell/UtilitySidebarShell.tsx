"use client";

import React, { useState } from "react";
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

const CATEGORY_LINKS = [
  { label: "Health & Medical", count: "10+", cat: "health", icon: HeartPulse },
  { label: "Life & Pure Term", count: "10+", cat: "term_life", icon: ShieldCheck },
  { label: "Motor & EV", count: "10+", cat: "motor", icon: Car },
  { label: "Travel Insurance", count: "10+", cat: "travel", icon: Plane },
  { label: "Home (BGR)", count: "10+", cat: "home", icon: Home },
  { label: "Jewellery & Valuables", count: "10+", cat: "jewellery", icon: Gem },
];

export function UtilitySidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCat = searchParams?.get("category") || "";
  const [collapsed, setCollapsed] = useState(false);
  const { sessionHistory, wipeSession, triggerInstallPWA, setInfoModal, t } = useAppShell();

  const engineLinks = [
    { label: t.nav.policyXray, href: "/tools/xray", icon: FileSearch },
    { label: t.nav.simulators, href: "/tools/simulators", icon: Calculator },
    { label: t.nav.insurers, href: "/tools/insurers", icon: Building2 },
    { label: t.nav.rulingsSchemes, href: "/tools/legal", icon: Scale },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-[1440px]">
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
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
            >
              <Home className="h-4 w-4 shrink-0 text-sage" />
              {!collapsed && <span>{t.nav.landingOverview}</span>}
            </Link>
          </div>

          <div>
            {!collapsed && <div className="editorial-eyebrow mb-2 px-3">{t.nav.compareBuy}</div>}
            <div className="space-y-0.5">
              {CATEGORY_LINKS.map((c) => {
                const Icon = c.icon;
                const isActive = pathname === "/tools/recommend" && activeCat === c.cat;
                return (
                  <Link
                    key={c.cat}
                    href={`/tools/recommend?category=${c.cat}`}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition duration-150 ease-editorial ${
                      isActive
                        ? "bg-elevated text-sage shadow-specular ring-1 ring-sage/25"
                        : "text-muted hover:bg-hoverwash hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{c.label}</span>}
                    </span>
                    {!collapsed && (
                      <span className="flex items-center gap-1 font-mono text-[11px] tabular-nums text-subtle">
                        {c.count}
                        <ChevronRight className="h-3 w-3" />
                      </span>
                    )}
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
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition duration-150 ease-editorial ${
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
                <span className="editorial-eyebrow">Session RAM ({sessionHistory.length})</span>
                <button
                  type="button"
                  onClick={wipeSession}
                  className="flex items-center gap-1 text-[11px] font-medium text-verdict-red hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  Wipe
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
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
          >
            <Download className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.installApp}</span>}
          </button>
          <button
            type="button"
            onClick={() => setInfoModal("sponsor")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-hoverwash hover:text-ink"
          >
            <Megaphone className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.sponsorSlot}</span>}
          </button>
          <button
            type="button"
            onClick={() => setInfoModal("donate")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-copper transition hover:bg-hoverwash"
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.donateFree}</span>}
          </button>
        </div>
      </aside>

      {/* Main Tool Canvas (Full Responsive Mobile + Tablet + Desktop) */}
      <main className="min-w-0 flex-1 px-3.5 py-5 sm:px-6 lg:px-8">
        {/* Compact Horizontal Quick-Nav Strip on Mobile (< md) */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1.5 md:hidden">
          <Link
            href="/tools/recommend?category=health"
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              pathname === "/tools/recommend"
                ? "border-ink bg-ink text-canvas"
                : "border-hairline bg-elevated text-muted"
            }`}
          >
            {t.nav.compareBuy}
          </Link>
          {engineLinks.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                pathname === e.href
                  ? "border-ink bg-ink text-canvas"
                  : "border-hairline bg-elevated text-muted"
              }`}
            >
              {e.label}
            </Link>
          ))}
        </div>
        {children}
      </main>
    </div>
  );
}
