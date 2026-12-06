"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Scale,
  Newspaper,
  Landmark,
  FileWarning,
  BookOpen,
  Copy,
  Check,
} from "lucide-react";
import { BUNDLED_DATA } from "@/lib/api";
import { formatINR } from "@/lib/localPrivacy";

type LegalTab = "pulse" | "rulings" | "govt" | "guides" | "dispute";

export default function LegalHubPage() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams?.get("tab") as LegalTab) || "pulse";
  const [tab, setTab] = useState<LegalTab>(
    ["pulse", "rulings", "govt", "guides", "dispute"].includes(initialTab)
      ? initialTab
      : "pulse"
  );

  // 3-Tier Dispute Dossier State
  const [insurerName, setInsurerName] = useState("Star Health and Allied Insurance");
  const [claimAmount, setClaimAmount] = useState(320000);
  const [tier, setTier] = useState<"tier1_gro" | "tier2_bima_bharosa" | "tier3_ombudsman">(
    "tier1_gro"
  );
  const [delayHours, setDelayHours] = useState(5);
  const [reason, setReason] = useState(
    "Unfair partial deduction of consumables and 5-hour hospital discharge delay."
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const q = searchParams?.get("tab") as LegalTab | null;
    if (q && ["pulse", "rulings", "govt", "guides", "dispute"].includes(q)) {
      setTab(q);
    }
  }, [searchParams]);

  const authorityLabel =
    tier === "tier1_gro"
      ? `Grievance Redressal Officer (GRO) — ${insurerName} (14-Day IRDAI SLA)`
      : tier === "tier2_bima_bharosa"
      ? "IRDAI Bima Bharosa Portal (bimabharosa.irdai.gov.in · Toll-Free 155255)"
      : "Office of the Insurance Ombudsman / Bima Lokpal (cioins.co.in · Free, Binding up to ₹50L)";

  const dischargePenaltyLine =
    delayHours > 3
      ? `\n- STATUTORY DISCHARGE PENALTY TRIGGERED: Final discharge was delayed ${delayHours} hours (> 3-hour IRDAI May 2024 Master Circular limit). Any extra hospital room/overstay charges MUST be borne by the insurer from shareholder funds.`
      : "";

  const generatedLetter = `To,
${authorityLabel}

Subject: Formal Reconsideration / Grievance — Unjustified Claim Deduction/Rejection of ${formatINR(claimAmount)} (Policy: [INSERT_POLICY_NO] / Claim: [INSERT_CLAIM_NO])

Dear Sir / Madam,

I formally contest the rejection / partial deduction of my claim amounting to ${formatINR(claimAmount)} against ${insurerName}.

1. DISPUTED REASON CITED BY INSURER/TPA:
"${reason}"

2. STATUTORY & SUPREME COURT GROUNDS:
- IRDAI (Protection of Policyholders' Interests) Regulations, 2024 & Master Circular on Health Insurance Business (May 2024: 1-hr cashless pre-auth, 3-hr final discharge clearance, 60-month moratorium cap).${dischargePenaltyLine}
- Supreme Court Precedents: Texco Marketing v. TATA AIG (2022) (uncommunicated/hidden exclusions unenforceable), Gurmel Singh v. National Insurance (2022) (no hyper-technical claim rejections), Manmohan Nanda v. United India (2021) (contra proferentem rule).

3. RELIEF SOUGHT:
Settle the legitimate claim of ${formatINR(claimAmount)} in full within statutory timelines or provide an itemized clause-cited justification before escalation to IRDAI Bima Bharosa (155255) & the Insurance Ombudsman (₹5,000/day insurer award delay penalty).

Yours faithfully,
[INSERT_NAME_LOCALLY_BEFORE_SENDING]
Policy No.: [INSERT_POLICY_NO] | Claim No.: [INSERT_CLAIM_NO]`;

  const copyLetter = async () => {
    await navigator.clipboard.writeText(generatedLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-16">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-copper">
          Indian Insurance Law · IRDAI 2024–2026 · Govt Schemes · Dispute Rescue
        </span>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Rules, Court Rulings, Govt Schemes & 3-Tier Claim Rescue
        </h1>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: "pulse", l: "Market Pulse (10)", i: Newspaper },
          { k: "rulings", l: "Supreme Court Rulings (7)", i: Scale },
          { k: "govt", l: "Govt Schemes (6)", i: Landmark },
          { k: "guides", l: "IRDAI Process Playbooks (7)", i: BookOpen },
          { k: "dispute", l: "3-Tier Dispute Drafter", i: FileWarning },
        ].map((item) => {
          const Icon = item.i;
          return (
            <button
              key={item.k}
              onClick={() => setTab(item.k as LegalTab)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.k
                  ? "border-copper bg-copper/15 text-ink"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 text-copper" />
              {item.l}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MARKET PULSE */}
      {tab === "pulse" && (
        <div className="grid gap-4 md:grid-cols-2">
          {BUNDLED_DATA.marketPulse.map((u) => (
            <div key={u.id} className="bento-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    u.impact_badge === "Helps You"
                      ? "bg-verdict-green/15 text-verdict-green"
                      : u.impact_badge === "Action Required"
                      ? "bg-accent/15 text-accent"
                      : "bg-verdict-amber/15 text-verdict-amber"
                  }`}
                >
                  {u.impact_badge} · {u.regulator}
                </span>
                <span className="font-mono text-[10px] text-subtle">
                  Effective {u.effective_date}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-ink">{u.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{u.summary}</p>
              <div className="mt-3 rounded-2xl border border-hairline bg-canvas p-3 text-xs text-ink">
                <strong className="text-copper">What to do:</strong> {u.action_for_consumer}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SUPREME COURT RULINGS */}
      {tab === "rulings" && (
        <div className="grid gap-4 md:grid-cols-2">
          {BUNDLED_DATA.rulings.map((r) => (
            <div key={r.ruling_id} className="bento-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    r.stance === "policyholder_warning"
                      ? "bg-verdict-amber/15 text-verdict-amber"
                      : "bg-verdict-green/15 text-verdict-green"
                  }`}
                >
                  {r.stance === "policyholder_warning" ? "Buyer Warning" : "Consumer Shield"} · {r.year}
                </span>
                <span className="text-[11px] text-subtle">{r.court}</span>
              </div>
              <h2 className="mt-3 text-base font-bold text-ink">{r.case_name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {r.holding_plain_english}
              </p>
              <div className="mt-3 rounded-2xl border border-hairline bg-canvas p-3 text-xs text-ink">
                <strong className="text-copper">How to use:</strong> {r.how_to_use_in_dispute}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: INDIAN GOVT SCHEMES */}
      {tab === "govt" && (
        <div className="grid gap-4 md:grid-cols-2">
          {BUNDLED_DATA.govtSchemes.map((s) => (
            <div key={s.scheme_id} className="bento-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">{s.name}</h2>
                <span className="rounded-full bg-copper/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-copper">
                  {s.annual_premium_inr === 0 ? "FREE" : `${formatINR(s.annual_premium_inr)}/yr`}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-muted">{s.eligibility}</p>
              <div className="mt-3 space-y-2 text-xs">
                <div className="rounded-2xl border border-verdict-green/25 bg-verdict-green/10 p-3">
                  <strong className="text-verdict-green">Covered:</strong>
                  <ul className="mt-1 space-y-1 text-muted">
                    {s.what_is_covered.map((c) => (
                      <li key={c}>• {c}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-verdict-amber/25 bg-verdict-amber/10 p-3">
                  <strong className="text-verdict-amber">Hidden Gaps:</strong>
                  <ul className="mt-1 space-y-1 text-muted">
                    {s.critical_gaps_and_watchouts.map((g) => (
                      <li key={g}>• {g}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-hairline bg-canvas p-3 text-ink">
                  <strong className="text-copper">Smart Top-Up Strategy:</strong>{" "}
                  {s.smart_pairing_advice}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: IRDAI PROCESS PLAYBOOKS */}
      {tab === "guides" && (
        <div className="space-y-4">
          {BUNDLED_DATA.guides.map((g) => (
            <div key={g.slug} className="bento-card rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">{g.title}</h2>
                <span className="rounded-full border border-hairline px-2.5 py-0.5 text-[10px] font-mono text-subtle">
                  {g.legal_anchor}
                </span>
              </div>
              <ol className="mt-3 space-y-2 text-xs text-muted">
                {g.steps.map((st, idx) => (
                  <li key={st} className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-copper/15 font-mono text-[10px] font-bold text-copper">
                      {idx + 1}
                    </span>
                    <span className="text-ink">{st}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: 3-TIER CLAIM DISPUTE ESCALATION DRAFTER */}
      {tab === "dispute" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-3xl p-5 lg:col-span-5">
            <div>
              <label className="text-xs text-muted">Escalation Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as typeof tier)}
                className="field-input mt-1"
              >
                <option value="tier1_gro">Tier 1 — Insurer GRO (14-Day SLA)</option>
                <option value="tier2_bima_bharosa">Tier 2 — IRDAI Bima Bharosa (155255)</option>
                <option value="tier3_ombudsman">Tier 3 — Insurance Ombudsman (Free, up to ₹50L)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted">Insurer Name</label>
              <input
                value={insurerName}
                onChange={(e) => setInsurerName(e.target.value)}
                className="field-input mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted">Claim Amount (₹)</label>
                <input
                  type="number"
                  value={claimAmount}
                  onChange={(e) => setClaimAmount(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-muted">Discharge Delay (Hrs)</label>
                <input
                  type="number"
                  min={0}
                  value={delayHours}
                  onChange={(e) => setDelayHours(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted">Rejection / Deduction Reason</label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="field-input mt-1"
              />
            </div>
            <p className="text-[11px] text-subtle">
              Zero PII required: Fill `[INSERT_POLICY_NO]` and your name locally in your email client before sending.
            </p>
          </div>

          <div className="bento-card flex flex-col justify-between rounded-3xl p-5 lg:col-span-7">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-copper">
                  Clause & Supreme Court Cited Legal Draft
                </span>
                <button
                  onClick={copyLetter}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-canvas hover:opacity-90"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy Draft"}
                </button>
              </div>
              <pre className="max-h-[460px] overflow-y-auto whitespace-pre-wrap rounded-2xl border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">
                {generatedLetter}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
