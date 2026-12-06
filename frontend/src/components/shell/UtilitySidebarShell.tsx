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
  { label: "Health & Medical", count: 14, cat: "health", icon: HeartPulse },
  { label: "Life & Pure Term", count: 10, cat: "term_life", icon: ShieldCheck },
  { label: "Motor & EV", count: 10, cat: "motor", icon: Car },
  { label: "Travel Insurance", count: 10, cat: "travel", icon: Plane },
  { label: "Home (BGR)", count: 10, cat: "home", icon: Home },
  { label: "Jewellery All-Risk", count: 10, cat: "jewellery", icon: Gem },
];

const ENGINE_LINKS = [
  { label: "Existing Policy X-Ray", href: "/tools/xray", icon: FileSearch },
  { label: "₹ Claim & Exit Simulators", href: "/tools/simulators", icon: Calculator },
  { label: "26 Insurer Analytics", href: "/tools/insurers", icon: Building2 },
  { label: "Govt Schemes & SC Law", href: "/tools/legal", icon: Scale },
];

export function UtilitySidebarShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCat = searchParams?.get("category") || "";
  const [collapsed, setCollapsed] = useState(false);
  const {
    sessionHistory,
    wipeSession,
    triggerInstallPWA,
    setInfoModal,
  } = useAppShell();

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[1440px]">
      {/* ihatepdf.cv + macOS Collapsible Utility Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-hairline bg-surface/65 transition-all duration-200 md:flex ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="p-3 space-y-5">
          <div className="flex items-center justify-between px-2 pt-1">
            {!collapsed && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Workspace
              </span>
            )}
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1.5 text-muted hover:bg-elevated hover:text-ink"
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
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-muted transition hover:bg-elevated hover:text-ink"
            >
              <Home className="h-4 w-4 shrink-0 text-copper" />
              {!collapsed && <span>Landing Overview</span>}
            </Link>
          </div>

          {/* 6 Standard Indian Categories (10+ Plans Each) */}
          <div>
            {!collapsed && (
              <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Buy / Compare (10+ Plans)
              </div>
            )}
            <div className="space-y-0.5">
              {CATEGORY_LINKS.map((c) => {
                const Icon = c.icon;
                const isActive =
                  pathname === "/tools/recommend" && activeCat === c.cat;
                return (
                  <Link
                    key={c.cat}
                    href={`/tools/recommend?category=${c.cat}`}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? "bg-elevated text-ink shadow-specular"
                        : "text-muted hover:bg-elevated/60 hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{c.label}</span>}
                    </span>
                    {!collapsed && (
                      <span className="flex items-center gap-1 text-[11px] tabular-nums text-subtle">
                        {c.count}
                        <ChevronRight className="h-3 w-3" />
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Core Audit & Legal Tools */}
          <div>
            {!collapsed && (
              <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Truth Engines
              </div>
            )}
            <div className="space-y-0.5">
              {ENGINE_LINKS.map((e) => {
                const Icon = e.icon;
                const active = pathname === e.href;
                return (
                  <Link
                    key={e.href}
                    href={e.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-elevated text-ink shadow-specular"
                        : "text-muted hover:bg-elevated/60 hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-accent" />
                    {!collapsed && <span className="truncate">{e.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Ephemeral In-RAM History + Panic Wipe */}
          {!collapsed && sessionHistory.length > 0 && (
            <div className="rounded-2xl border border-hairline bg-canvas/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-subtle">
                  Session RAM ({sessionHistory.length})
                </span>
                <button
                  onClick={wipeSession}
                  className="flex items-center gap-1 text-[10px] text-verdict-red hover:underline"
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
                    className="block truncate text-[11px] text-muted hover:text-ink"
                  >
                    • {h.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Utility Stack (Exact SS1: Install App · Sponsor a Slot · Donate) */}
        <div className="border-t border-hairline p-3 space-y-1">
          <button
            onClick={triggerInstallPWA}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted transition hover:bg-elevated hover:text-ink"
          >
            <Download className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Install App</span>}
          </button>
          <button
            onClick={() => setInfoModal("sponsor")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted transition hover:bg-elevated hover:text-ink"
          >
            <Megaphone className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sponsor a Slot</span>}
          </button>
          <button
            onClick={() => setInfoModal("donate")}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-copper transition hover:bg-elevated"
          >
            <HeartHandshake className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Donate · Keep Free</span>}
          </button>
        </div>
      </aside>

      {/* Main Tool Canvas */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
