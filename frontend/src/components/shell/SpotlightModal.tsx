"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  ShieldCheck,
  Calculator,
  Building2,
  Scale,
  FileSearch,
  ArrowRight,
  X,
  Landmark,
} from "lucide-react";
import { useAppShell } from "./AppContext";
import { BUNDLED_DATA } from "@/lib/api";

export function SpotlightModal() {
  const { spotlightOpen, setSpotlightOpen, infoModal, setInfoModal } = useAppShell();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const items = useMemo(() => {
    const base = [
      {
        type: "Tool",
        title: "Compare & Buy — 10+ Ranked Plans by IRDAI Underwriting",
        sub: "Health, Term Life, Motor & EV, Travel, Home (BGR) & Jewellery",
        href: "/tools/recommend?category=health",
        icon: ShieldCheck,
      },
      {
        type: "Tool",
        title: "Existing / Office Policy X-Ray Auditor",
        sub: "Local browser PII redaction + Cyclic Reflective Clause Trap Audit",
        href: "/tools/xray",
        icon: FileSearch,
      },
      {
        type: "Tool",
        title: "Deterministic ₹ Claim & Endowment Exit Simulators",
        sub: "Room-Rent Proportionate Cut, Flood Lock, Endowment IRR, Corporate GHI",
        href: "/tools/simulators",
        icon: Calculator,
      },
      {
        type: "Tool",
        title: "Indian Insurers' Track Record & Side-by-Side Analytics",
        sub: "Count CSR vs Amount CSR, Denials, Complaints/10k, Solvency & Plans",
        href: "/tools/insurers",
        icon: Building2,
      },
      {
        type: "Tool",
        title: "Supreme Court Rulings, Public Schemes & Dispute Thinking Engine",
        sub: "Search SC/HC/NCDRC rulings, Central/State/LIC/India Post schemes & GraphRAG",
        href: "/tools/legal",
        icon: Scale,
      },
      ...BUNDLED_DATA.insurers.map((i) => ({
        type: "Insurer",
        title: i.display_name,
        sub: `Count CSR ${i.metrics.claim_settlement_ratio_count_pct}% · Amount CSR ${i.metrics.amount_settlement_ratio_pct}% · Solvency ${i.metrics.solvency_ratio}x`,
        href: `/tools/insurers?focus=${i.insurer_id}`,
        icon: Building2,
      })),
      ...BUNDLED_DATA.plans.map((p) => ({
        type: "Plan",
        title: p.plan_name,
        sub: `${p.category.toUpperCase()} · UIN ${p.uin}`,
        href: `/tools/recommend?category=${p.category}`,
        icon: ShieldCheck,
      })),
      ...BUNDLED_DATA.rulings.map((r) => ({
        type: "Ruling",
        title: `${r.case_name} (${r.year})`,
        sub: r.holding_plain_english.slice(0, 110) + "...",
        href: `/tools/legal?tab=rulings`,
        icon: Scale,
      })),
      ...BUNDLED_DATA.govtSchemes.map((s) => ({
        type: "Scheme",
        title: s.name,
        sub: `${(s as { state_name?: string }).state_name || "All India"} · ${s.eligibility.slice(0, 95)}`,
        href: `/tools/legal?tab=govt`,
        icon: Landmark,
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base.slice(0, 8);
    return base
      .filter(
        (x) =>
          x.title.toLowerCase().includes(q) ||
          x.sub.toLowerCase().includes(q) ||
          x.type.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [query]);

  const navigate = (href: string) => {
    setSpotlightOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <AnimatePresence>
        {spotlightOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setSpotlightOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="editorial-feed w-full max-w-2xl"
            >
              <div className="flex items-center gap-3 border-b border-hairline bg-surface/60 px-5 py-4">
                <Search className="h-4 w-4 text-sage" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search plans, Indian insurers, Supreme Court rulings, Karnataka/Central/LIC/Post schemes..."
                  className="w-full bg-transparent text-sm text-ink placeholder:text-subtle focus:outline-none"
                />
                <button
                  onClick={() => setSpotlightOpen(false)}
                  className="rounded-lg border border-hairline bg-elevated px-2 py-1 font-mono text-[10px] text-muted hover:text-ink"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-[60vh] divide-y divide-hairline overflow-y-auto">
                {items.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`${item.title}-${idx}`}
                      onClick={() => navigate(item.href)}
                      className="editorial-row flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-sage">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-ink">
                              {item.title}
                            </span>
                            <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-muted">
                              {item.type}
                            </span>
                          </div>
                          <p className="truncate text-xs text-muted">{item.sub}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-subtle" />
                    </button>
                  );
                })}
                {items.length === 0 && (
                  <div className="px-6 py-10 text-center text-sm text-muted">
                    No matching insurers, plans, rulings, or schemes for &ldquo;{query}&rdquo;.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Transparent Sponsor / Donate Modal */}
      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInfoModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              onClick={(e) => e.stopPropagation()}
              className="bento-card w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="editorial-eyebrow">100% Commission-Free Pledge</span>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-ink">
                    {infoModal === "donate"
                      ? "Keep WhatsInPolicy Independent"
                      : "Sponsor a Non-Insurer Slot"}
                  </h3>
                </div>
                <button
                  onClick={() => setInfoModal(null)}
                  className="rounded-full p-1.5 text-muted hover:bg-hoverwash hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {infoModal === "donate"
                  ? "WhatsInPolicy accepts ₹0 from insurance companies, brokers, or lead aggregators. Voluntary community support helps keep servers, IRDAI data updates, and Supreme Court ruling indexing free for every Indian family."
                  : "To preserve total neutrality, insurance companies and brokers are strictly prohibited from sponsoring slots. Only non-insurance privacy/developer tools may request a static, zero-tracking sponsorship badge."}
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => setInfoModal(null)}
                  className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
