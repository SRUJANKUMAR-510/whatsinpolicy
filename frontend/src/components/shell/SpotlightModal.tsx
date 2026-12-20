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
import { DONATE_REDIRECT_URL, SPONSOR_REDIRECT_URL } from "@/lib/siteConfig";

export function SpotlightModal() {
  const { spotlightOpen, setSpotlightOpen, infoModal, setInfoModal, lang } = useAppShell();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const items = useMemo(() => {
    const base = [
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "तुलना करें और चुनें — IRDAI ज़रूरतों व बजट के अनुसार प्लान"
            : "Compare & Buy — Ranked Plans by Indian Underwriting & Budget",
        sub:
          lang === "hi"
            ? "हेल्थ, टर्म लाइफ, मोटर व ईवी, ट्रैवल, होम (BGR) और ज्वेलरी"
            : "Health, Term Life, Motor & EV, Travel, Home & Valuables/Gadgets/Cyber/Pet",
        href: "/tools/recommend?category=health",
        icon: ShieldCheck,
      },
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "मौजूदा और ऑफ़िस पॉलिसी एक्स-रे"
            : "Existing & Office Policy X-Ray Auditor",
        sub:
          lang === "hi"
            ? "ब्राउज़र में निजी जानकारी सुरक्षा + छिपी शर्तों की पूरी जांच"
            : "Local browser personal-ID masking + clause trap audit",
        href: "/tools/xray",
        icon: FileSearch,
      },
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "₹ क्लेम, टर्म कवर व LIC एग्ज़िट सिम्युलेटर"
            : "₹ Claim, Cover & Endowment Exit Simulators",
        sub:
          lang === "hi"
            ? "रूम-रेंट कटौती, फ्लड लॉक, एंडोमेंट IRR, ऑफ़िस GHI, टर्म HLV व होम BGR"
            : "Room-Rent Cut, Flood Lock, Endowment IRR, Corporate GHI, Term HLV & Home BGR",
        href: "/tools/simulators",
        icon: Calculator,
      },
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "भारतीय बीमा कंपनियों का ट्रैक रिकॉर्ड"
            : "Indian Insurers' Track Record & Side-by-Side Analytics",
        sub:
          lang === "hi"
            ? "काउंट बनाम अमाउंट CSR, अस्वीकृति, शिकायतें, सॉल्वेंसी व प्लान"
            : "Count CSR vs Amount Paid, Complaints/10k, Solvency & Plans",
        href: "/tools/insurers",
        icon: Building2,
      },
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "केंद्र, राज्य, LIC, भारतीय डाक व PPP योजनाएँ"
            : "Central, State, LIC, India Post & PPP Public Schemes",
        sub:
          lang === "hi"
            ? "केंद्र सरकार, 14+ राज्य, LIC, डाक जीवन बीमा (PLI/RPLI) व PPP योजनाएँ"
            : "Central Govt, State Govt, LIC Public, India Post (PLI/RPLI) & PPP Schemes",
        href: "/tools/schemes",
        icon: Landmark,
      },
      {
        type: lang === "hi" ? "टूल" : "Tool",
        title:
          lang === "hi"
            ? "कोर्ट फैसले, विवाद विश्लेषक व शिकायत ड्राफ़्टर"
            : "Court Rulings, Claim Dispute Analyzer & IRDAI Playbooks",
        sub:
          lang === "hi"
            ? "सुप्रीम कोर्ट व हाई कोर्ट के फैसले, क्लेम जांच, 3-स्तरीय नोटिस और IRDAI नियम"
            : "Supreme Court / HC / NCDRC rulings, dispute case analyzer & 3-tier notices",
        href: "/tools/legal",
        icon: Scale,
      },
      ...BUNDLED_DATA.insurers.map((i) => ({
        type: lang === "hi" ? "कंपनी" : "Insurer",
        title: i.display_name,
        sub: `Count CSR ${i.metrics.claim_settlement_ratio_count_pct}% · Amount Paid ${i.metrics.amount_settlement_ratio_pct}% · Solvency ${i.metrics.solvency_ratio}x`,
        href: `/tools/insurers?focus=${i.insurer_id}`,
        icon: Building2,
      })),
      ...BUNDLED_DATA.plans.map((p) => ({
        type: lang === "hi" ? "प्लान" : "Plan",
        title: p.plan_name,
        sub: `${p.category.toUpperCase()} · UIN ${p.uin}`,
        href: `/tools/recommend?category=${p.category}`,
        icon: ShieldCheck,
      })),
      ...BUNDLED_DATA.rulings.map((r) => ({
        type: lang === "hi" ? "फैसला" : "Ruling",
        title: `${r.case_name} (${r.year})`,
        sub: r.holding_plain_english.slice(0, 110) + "...",
        href: `/tools/legal?tab=rulings`,
        icon: Scale,
      })),
      ...BUNDLED_DATA.govtSchemes.map((s) => ({
        type: lang === "hi" ? "योजना" : "Scheme",
        title: s.name,
        sub: `${(s as { state_name?: string }).state_name || "All India"} · ${s.eligibility.slice(0, 95)}`,
        href: `/tools/schemes`,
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
  }, [query, lang]);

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
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-3 pt-6 backdrop-blur-sm sm:px-4 sm:pt-20"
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
                <Search className="h-4 w-4 shrink-0 text-sage" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    lang === "hi"
                      ? "प्लान, भारतीय बीमा कंपनियाँ, सुप्रीम कोर्ट फैसले, राज्य/LIC/डाक/PPP योजनाएँ खोजें..."
                      : "Search plans, Indian insurers, Supreme Court rulings, Central/State/LIC/Post/PPP schemes..."
                  }
                  className="w-full bg-transparent text-sm text-ink placeholder:text-subtle focus:outline-none"
                />
                <button
                  type="button"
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
                      type="button"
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
                    {lang === "hi"
                      ? `"${query}" के लिए कोई कंपनी, प्लान, फैसला या योजना नहीं मिली।`
                      : `No matching insurers, plans, rulings, or schemes for "${query}".`}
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
                  <span className="editorial-eyebrow">
                    {infoModal === "install"
                      ? lang === "hi"
                        ? "ऐप इंस्टॉल गाइड"
                        : "Install as an App"
                      : lang === "hi"
                      ? "100% कमीशन-मुक्त संकल्प"
                      : "100% Commission-Free Pledge"}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-ink">
                    {infoModal === "install"
                      ? lang === "hi"
                        ? "WhatsInPolicy ऐप इंस्टॉल करें"
                        : "Add WhatsInPolicy to Your Device"
                      : infoModal === "donate"
                      ? lang === "hi"
                        ? "WhatsInPolicy को स्वतंत्र रखें"
                        : "Keep WhatsInPolicy Independent"
                      : lang === "hi"
                      ? "गैर-बीमा स्लॉट स्पॉन्सर करें"
                      : "Sponsor a Non-Insurer Slot"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-full p-1.5 text-muted hover:bg-hoverwash hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {infoModal === "install"
                  ? lang === "hi"
                    ? "डेस्कटॉप Chrome/Edge पर एड्रेस बार के दाईं ओर स्थित Install आइकन पर क्लिक करें। मोबाइल (Android Chrome या iPhone Safari) पर Share / Menu → 'Add to Home Screen' चुनें—कोई ऐप स्टोर या लॉगिन ज़रूरी नहीं।"
                    : "On Desktop Chrome/Edge, click the Install icon on the right side of the address bar. On Mobile (Android Chrome or iPhone Safari), tap Share / Menu → 'Add to Home Screen' for instant one-tap access."
                  : infoModal === "donate"
                  ? lang === "hi"
                    ? "WhatsInPolicy किसी भी बीमा कंपनी, ब्रोकर या लीड एग्रीगेटर से ₹0 लेता है। समुदाय का स्वैच्छिक सहयोग IRDAI डेटा अपडेट और कोर्ट फैसलों की सूची को हर भारतीय परिवार के लिए मुफ़्त बनाए रखता है।"
                    : "WhatsInPolicy accepts ₹0 from insurance companies, brokers, or lead aggregators. Voluntary community support helps keep servers, IRDAI data updates, and Supreme Court ruling indexing free for every Indian family."
                  : lang === "hi"
                  ? "पूर्ण निष्पक्षता के लिए बीमा कंपनियों और ब्रोकरों को स्पॉन्सरशिप की अनुमति नहीं है। केवल गैर-बीमा प्राइवेसी या डेवलपर टूल ही बिना ट्रैकिंग वाले स्पॉन्सर बैज के लिए आवेदन कर सकते हैं।"
                  : "To preserve total neutrality, insurance companies and brokers are strictly prohibited from sponsoring slots. Only non-insurance privacy/developer tools may request a static, zero-tracking sponsorship badge."}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
                >
                  {lang === "hi" ? "बंद करें" : "Close"}
                </button>
                {infoModal === "sponsor" && (
                  <a
                    href={SPONSOR_REDIRECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
                  >
                    {lang === "hi" ? "स्पॉन्सर स्लॉट बुक करें ↗" : "Request Sponsor Slot ↗"}
                  </a>
                )}
                {infoModal === "donate" && (
                  <a
                    href={DONATE_REDIRECT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
                  >
                    {lang === "hi" ? "सहयोग करें (मुफ़्त रखें) ↗" : "Support · Keep Free ↗"}
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
