"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  ShieldCheck,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import {
  askPolicyCopilotStream,
  type CopilotCitation,
  type CopilotMeta,
  type CopilotTurn,
} from "@/lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations?: CopilotCitation[];
  mode?: CopilotMeta["mode"];
  model?: string;
  streaming?: boolean;
}

interface PolicyCopilotChatProps {
  policyText: string;
  /* eslint-disable @typescript-eslint/no-explicit-any */
  audit: any;
}

function getStarterQuestions(category: string, lang: "en" | "hi"): string[] {
  const cat = (category || "health").toLowerCase();
  if (cat === "motor") {
    return lang === "hi"
      ? [
          "क्या मानसून में इंजन फ्लड लॉक और प्लास्टिक पार्ट्स कवर हैं?",
          "₹1.5 लाख के एक्सीडेंट रिपेयर में मेरी जेब से कितना खर्च होगा?",
          "क्या ज़ीरो-डेप्रिसिएशन और कंज्यूमेबल्स शामिल हैं?",
          "रिन्यूअल से पहले मुझे कौन-से ऐड-ऑन जुड़वाने चाहिए?",
        ]
      : [
          "Are monsoon flood engine lock and plastic parts covered?",
          "On a ₹1.5L accident repair, how much would I pay out of pocket?",
          "Are Zero-Depreciation and consumables included in this wording?",
          "Which add-ons should I add before my next renewal?",
        ];
  }
  if (cat === "endowment_ulip") {
    return lang === "hi"
      ? [
          "इस पॉलिसी का अनुमानित वार्षिक रिटर्न (IRR) कितना बन रहा है?",
          "अगर मैं इसे पेड-अप या सरेंडर करूँ तो क्या नुकसान या फायदा होगा?",
          "क्या 30-दिन का फ्री-लुक रिफंड लागू हो सकता है?",
          "बोनस और गारंटीड मैच्योरिटी में क्या फर्क है?",
        ]
      : [
          "What are the surrender or paid-up conditions in this policy wording?",
          "Is any 30-day free-look cancellation right mentioned here?",
          "What is guaranteed vs. non-guaranteed bonus in this wording?",
          "Should I hold, make paid-up, or check IRDAI Year-1+ surrender value?",
        ];
  }
  return lang === "hi"
    ? [
        "अगर ₹6 लाख का अस्पताल बिल प्राइवेट रूम में आए, तो मेरी जेब से कितने लगेंगे?",
        "क्या रूम-रेंट कैप, को-पे या मोतियाबिंद (cataract) पर कोई सीमा है?",
        "पुरानी बीमारी (PED) और वेटिंग पीरियड सरल भाषा में समझाएं",
        "पोर्ट करने से पहले मुझे कंपनी से क्या लिखित सवाल पूछने चाहिए?",
      ]
    : [
        "If my hospital bill is ₹6L in a single private room, what will I pay?",
        "Are room rent, co-pay, or cataract / modern treatments capped?",
        "Explain the waiting periods and exclusions in plain English",
        "What should I verify before porting this policy to another insurer?",
      ];
}

export function PolicyCopilotChat({ policyText, audit }: PolicyCopilotChatProps) {
  const { airGappedMode, lang, t } = useAppShell();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [activeMeta, setActiveMeta] = useState<CopilotMeta | null>(null);
  const [openCitations, setOpenCitations] = useState<Record<string, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);

  const category = String(audit?.policy_spec?.category || "health");
  const starters = useMemo(() => getStarterQuestions(category, lang), [category, lang]);

  const auditSummary = useMemo(() => {
    if (!audit) return null;
    return {
      plan_name: audit?.policy_spec?.plan_name ? String(audit.policy_spec.plan_name).slice(0, 150) : null,
      insurer_name: audit?.policy_spec?.insurer_name ? String(audit.policy_spec.insurer_name).slice(0, 150) : null,
      category,
      transparency_score:
        typeof audit?.transparency_score === "number" ? audit.transparency_score : null,
      overall_traffic_light:
        audit?.overall_traffic_light === "green" ||
        audit?.overall_traffic_light === "amber" ||
        audit?.overall_traffic_light === "red"
          ? audit.overall_traffic_light
          : null,
      verdict_headline: audit?.hold_or_exit?.headline
        ? String(audit.hold_or_exit.headline).slice(0, 250)
        : null,
      red_traps: (audit?.red_traps || [])
        .slice(0, 6)
        .map((f: { title?: string }) => String(f?.title || "").slice(0, 140))
        .filter(Boolean),
      watchouts: (audit?.watchouts || [])
        .slice(0, 6)
        .map((f: { title?: string }) => String(f?.title || "").slice(0, 140))
        .filter(Boolean),
      pros: (audit?.pros || [])
        .slice(0, 6)
        .map((f: { title?: string }) => String(f?.title || "").slice(0, 140))
        .filter(Boolean),
    };
  }, [audit, category]);

  const hasContext = policyText.trim().length >= 40;

  const sendQuestion = async (rawPrompt?: string) => {
    const trimmed = (rawPrompt ?? question).trim();
    if (!trimmed || trimmed.length < 3 || streaming || !hasContext) return;

    const priorTurns: CopilotTurn[] = messages
      .filter((m) => !m.streaming && m.text.trim().length > 0)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsgId = `u_${Date.now()}`;
    const assistantMsgId = `a_${Date.now() + 1}`;

    setQuestion("");
    setStreaming(true);
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", text: trimmed },
      { id: assistantMsgId, role: "assistant", text: "", streaming: true },
    ]);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    await askPolicyCopilotStream(
      {
        policyText,
        question: trimmed,
        history: priorTurns,
        language: lang,
        categoryHint: category,
        auditSummary,
        offlineMode: airGappedMode,
      },
      {
        onMeta: (meta) => {
          setActiveMeta(meta);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, citations: meta.citations, mode: meta.mode, model: meta.model }
                : m
            )
          );
        },
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, text: m.text + chunk } : m))
          );
        },
        onDone: (meta) => {
          setActiveMeta(meta);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    streaming: false,
                    mode: meta.mode,
                    model: meta.model,
                    citations: meta.citations.length > 0 ? meta.citations : m.citations,
                  }
                : m
            )
          );
        },
      },
      controller.signal
    );

    setStreaming(false);
  };

  const resetChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages([]);
    setOpenCitations({});
  };

  if (!hasContext) return null;

  const isGeminiLive = activeMeta?.mode === "gemini_live";

  return (
    <div className="mt-5 rounded-2xl border border-sage/35 bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3.5">
        <div>
          <span className="editorial-eyebrow flex items-center gap-1.5 text-sage">
            <Sparkles className="h-3.5 w-3.5 shrink-0" /> {t.xray.copilotEyebrow}
          </span>
          <h3 className="mt-1 font-serif text-xl font-medium text-ink sm:text-2xl">
            {t.xray.copilotTitle}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.xray.copilotSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold ${
              isGeminiLive
                ? "border-verdict-green/35 bg-verdict-green/10 text-verdict-green"
                : "border-sage/30 bg-sage/10 text-sage"
            }`}
          >
            <ShieldCheck className="h-3 w-3 shrink-0" />
            {activeMeta
              ? isGeminiLive
                ? t.xray.copilotLiveBadge
                : t.xray.copilotLocalBadge
              : t.xray.copilotZeroRetention}
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-2.5 py-1 text-[11px] font-medium text-muted hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" /> {t.xray.copilotClear}
            </button>
          )}
        </div>
      </div>

      {/* Category-Aware One-Click Starter Questions */}
      <div className="mt-3.5 flex flex-wrap gap-2">
        {starters.map((q) => (
          <button
            key={q}
            type="button"
            disabled={streaming}
            onClick={() => sendQuestion(q)}
            className="rounded-full border border-hairline bg-elevated px-3 py-1.5 text-left text-xs text-ink transition hover:border-sage/50 hover:bg-sage/[0.08] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Streaming Multi-Turn Conversation Thread */}
      {messages.length > 0 && (
        <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-hairline bg-canvas p-3.5">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const citationsOpen = Boolean(openCitations[msg.id]);
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                    isUser
                      ? "bg-sage text-white"
                      : "border border-hairline bg-surface text-ink"
                  }`}
                >
                  <div className="whitespace-pre-wrap">
                    {msg.text || (msg.streaming ? t.xray.copilotThinking : "")}
                    {msg.streaming && (
                      <span className="ml-1 inline-block h-3 w-1.5 animate-pulse rounded-sm bg-sage align-middle" />
                    )}
                  </div>

                  {!isUser && msg.citations && msg.citations.length > 0 && !msg.streaming && (
                    <div className="mt-2.5 border-t border-hairline pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenCitations((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-sage hover:underline"
                      >
                        <BookOpen className="h-3 w-3" />
                        {t.xray.copilotSourcesLabel} ({msg.citations.length})
                        {citationsOpen ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                      {citationsOpen && (
                        <div className="mt-2 space-y-1.5">
                          {msg.citations.map((cit, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-hairline bg-elevated px-2.5 py-1.5 font-mono text-[10.5px] text-muted"
                            >
                              <span className="font-semibold text-ink">
                                Pg {cit.page_number}:
                              </span>{" "}
                              &ldquo;{cit.excerpt}&rdquo;
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion();
        }}
        className="mt-3.5 flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={600}
          placeholder={t.xray.copilotPlaceholder}
          aria-label={t.xray.copilotTitle}
          className="field-input flex-1 text-xs sm:text-sm"
        />
        <button
          type="submit"
          disabled={streaming || question.trim().length < 3}
          className="btn-primary shrink-0 text-xs sm:text-sm"
        >
          <Send className="h-3.5 w-3.5" />
          {streaming ? t.xray.copilotThinking : t.xray.copilotSend}
        </button>
      </form>
    </div>
  );
}
