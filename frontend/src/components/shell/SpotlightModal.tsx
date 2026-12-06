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
        title: "Buy / Compare Top 10+ Insurance Plans",
        sub: "Health, Term Life, Motor/EV, Travel, Home & Jewellery",
        href: "/tools/recommend?category=health",
        icon: ShieldCheck,
      },
      {
        type: "Tool",
        title: "Existing / Office Policy X-Ray Auditor",
        sub: "Local browser PII redaction + Traffic-Light Trap Score",
        href: "/tools/xray",
        icon: FileSearch,
      },
      {
        type: "Tool",
        title: "Deterministic ₹ Claim & LIC Exit Simulators",
        sub: "Room-Rent Proportionate Cut, Flood Lock, Endowment IRR, Corporate GHI",
        href: "/tools/simulators",
        icon: Calculator,
      },
      {
        type: "Tool",
        title: "26 IRDAI Insurer Analytics & Side-by-Side Comparator",
        sub: "Count CSR vs Amount CSR, Denials, Complaints/10k, Solvency",
        href: "/tools/insurers",
        icon: Building2,
      },
      {
        type: "Tool",
        title: "Supreme Court Rulings, Govt Schemes & 3-Tier Ombudsman Drafter",
        sub: "PM-JAY, Vaya Vandana 70+, CGHS, ESIC, Bima Bharosa 155255",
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
        type: "SC Ruling",
        title: `${r.case_name} (${r.year})`,
        sub: r.holding_plain_english.slice(0, 110) + "...",
        href: `/tools/legal?tab=rulings`,
        icon: Scale,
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
      .slice(0, 12);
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
            transition={{ duration: 0.16 }}
            onClick={() => setSpotlightOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-20 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="bento-card w-full max-w-2xl overflow-hidden rounded-3xl"
            >
              <div className="flex items-center gap-3 border-b border-hairline px-5 py-4">
                <Search className="h-5 w-5 text-muted" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 64 plans, 26 insurers (HDFC, ICICI, Kotak, LIC), SC rulings, or tools..."
                  className="w-full bg-transparent text-base text-ink placeholder:text-subtle focus:outline-none"
                />
                <button
                  onClick={() => setSpotlightOpen(false)}
                  className="rounded-lg border border-hairline px-2 py-1 text-xs text-muted hover:text-ink"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {items.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`${item.title}-${idx}`}
                      onClick={() => navigate(item.href)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-elevated"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-canvas text-copper">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-ink">
                              {item.title}
                            </span>
                            <span className="rounded-full border border-hairline px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted">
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
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ethical Sponsor / Donate Modal (SS1 + SS2 IRDAI Safe Harbor) */}
      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInfoModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="bento-card w-full max-w-lg rounded-3xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-block rounded-full border border-hairline px-3 py-1 text-xs font-semibold text-copper">
                    {infoModal === "sponsor"
                      ? "Ethical Non-Insurance Sponsorship"
                      : "Keep WhatsInPolicy 100% Free & Independent"}
                  </span>
                  <h3 className="mt-2 text-xl font-bold tracking-tight text-ink">
                    {infoModal === "sponsor"
                      ? "Sponsor a Community Slot (Zero Insurers Allowed)"
                      : "Every Tool Here Stays Free — Zero Catch"}
                  </h3>
                </div>
                <button
                  onClick={() => setInfoModal(null)}
                  className="rounded-full p-1.5 text-muted hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {infoModal === "sponsor"
                  ? "To protect our IRDAI non-intermediary Safe Harbor and 100% consumer neutrality, WhatsInPolicy strictly refuses sponsorships, referral fees, or ads from insurance companies, brokers, TPAs, and web aggregators. Only independent developer tools, productivity SaaS, and consumer privacy products may sponsor static slots (zero tracking scripts)."
                  : "WhatsInPolicy charges ₹0, requires zero sign-up, collects zero phone numbers, and takes ₹0 commission from insurers. Community support funds our open IRDAI CIS indexing and cloud hosting so Indian families never get trapped by fine print."}
              </p>
              <div className="mt-5 rounded-2xl border border-hairline bg-canvas p-4 text-xs text-muted">
                <strong className="text-ink">Independence Guarantee:</strong>{" "}
                0 tracking pixels · 0 affiliate links · 100% open methodology.
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
