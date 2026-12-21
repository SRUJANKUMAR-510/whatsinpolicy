"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";

const RAW_SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "").trim();
export const TURNSTILE_SITE_KEY = /^0x4[0-9A-Za-z_-]{16,}$/.test(RAW_SITE_KEY)
  ? RAW_SITE_KEY
  : "0x4AAAAAAG640KuUxjCU4unB";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          language?: string;
          appearance?: "always" | "execute" | "interaction-only";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
      reset: (widgetId: string) => void;
    };
  }
}

let turnstileScriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (turnstileScriptPromise) return turnstileScriptPromise;

  turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById("cf-turnstile-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Turnstile script failed")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.id = "cf-turnstile-script";
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileScriptPromise = null;
      reject(new Error("Turnstile script failed"));
    };
    document.head.appendChild(script);
  });
  return turnstileScriptPromise;
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  resetKey?: number;
}

export function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
}: TurnstileWidgetProps) {
  const { airGappedMode, theme, lang } = useAppShell();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);
  onVerifyRef.current = onVerify;
  onExpireRef.current = onExpire;
  onErrorRef.current = onError;

  const isOffline =
    airGappedMode || (typeof navigator !== "undefined" && navigator.onLine === false);
  const shouldRenderWidget = Boolean(TURNSTILE_SITE_KEY) && !isOffline;

  useEffect(() => {
    if (!shouldRenderWidget) return;
    let cancelled = false;
    setLoadFailed(false);

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore stale widget cleanup
          }
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: theme === "dark" ? "dark" : "light",
          language: lang === "hi" ? "hi" : "en",
          appearance: "always",
          callback: (token: string) => onVerifyRef.current(token),
          "expired-callback": () => onExpireRef.current?.(),
          "error-callback": () => {
            setLoadFailed(true);
            onErrorRef.current?.();
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          onErrorRef.current?.();
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [shouldRenderWidget, theme, lang, resetKey]);

  if (!shouldRenderWidget) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-sage/25 bg-sage/[0.06] px-3 py-2 text-[11.5px] text-muted">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sage" />
        <span>
          {airGappedMode
            ? lang === "hi"
              ? "ऑफ़लाइन सेफ़ मोड सक्रिय — कोई बाहरी स्क्रिप्ट लोड नहीं की गई।"
              : "Offline Safe Mode active — zero external scripts loaded."
            : lang === "hi"
            ? "स्पैम-मुक्त सुरक्षित सबमिशन · कोई लॉगिन या फ़ोन नंबर आवश्यक नहीं।"
            : "Spam-protected submission · No login, email, or phone number required."}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-[65px]" />
      {loadFailed ? (
        <p className="text-[11px] text-verdict-amber">
          {lang === "hi"
            ? "Cloudflare सुरक्षा जांच लोड नहीं हो सकी। कृपया इंटरनेट जांचें या पेज रिफ्रेश करें।"
            : "Could not load Cloudflare verification. Check your connection or refresh to retry."}
        </p>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-[11px] text-muted">
          <ShieldCheck className="h-3 w-3 shrink-0 text-sage" />
          {lang === "hi"
            ? "Cloudflare Turnstile मानव जांच · कोई लॉगिन, फ़ोन या कुकी ट्रैकिंग नहीं।"
            : "Cloudflare Turnstile human check · No login, phone number, or ad cookies."}
        </p>
      )}
    </div>
  );
}
