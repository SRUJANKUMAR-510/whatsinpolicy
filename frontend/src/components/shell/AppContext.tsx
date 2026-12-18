"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import { getDict, type Lang, type UIStrings } from "@/lib/i18n";

export interface EphemeralHistoryItem {
  id: string;
  label: string;
  href: string;
  timestamp: string;
}

interface ThemeOrigin {
  clientX: number;
  clientY: number;
}

export type InfoModalKind = "sponsor" | "donate" | "install" | null;

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: (origin?: ThemeOrigin) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: UIStrings;
  seniorMode: boolean;
  toggleSeniorMode: () => void;
  airGappedMode: boolean;
  toggleAirGappedMode: () => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  infoModal: InfoModalKind;
  setInfoModal: (m: InfoModalKind) => void;
  sessionHistory: EphemeralHistoryItem[];
  pushHistory: (label: string, href: string) => void;
  wipeSession: () => void;
  triggerInstallPWA: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

/* eslint-disable @typescript-eslint/no-explicit-any */
export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // Editorial Paper Daylight default with radial light-beam Warm Obsidian Dark toggle
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [lang, setLang] = useState<Lang>("en");
  const [seniorMode, setSeniorMode] = useState(false);
  const [airGappedMode, setAirGappedMode] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalKind>(null);
  const [sessionHistory, setSessionHistory] = useState<EphemeralHistoryItem[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [beamSweep, setBeamSweep] = useState<{
    x: number;
    y: number;
    toTheme: "light" | "dark";
    key: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-senior", seniorMode ? "true" : "false");
  }, [seniorMode]);

  // Register lightweight offline-first PWA Service Worker (enables native Install App + offline access)
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" || window.location.hostname === "localhost")
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  // Global Trackpad / Mouse Wheel Guard: NEVER increment/decrement <input type="number"> on scroll
  useEffect(() => {
    const onWheel = () => {
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement &&
        active.type === "number"
      ) {
        active.blur();
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true, capture: true });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, []);

  // Global Keyboard Shortcuts: Ctrl/Cmd+K Spotlight + Smart ESC Dismiss & Back Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
        return;
      }

      if (e.key === "Escape") {
        // Respect drawers/modals that already handled Escape in capture phase
        if (e.defaultPrevented) return;

        if (spotlightOpen) {
          e.preventDefault();
          setSpotlightOpen(false);
          return;
        }
        if (infoModal) {
          e.preventDefault();
          setInfoModal(null);
          return;
        }

        // If user is typing inside an input/textarea/select, blur it first
        const active = document.activeElement;
        if (
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement
        ) {
          active.blur();
          return;
        }

        // On any tool page with no modal open, ESC navigates cleanly back (or Home)
        if (pathname && pathname !== "/") {
          e.preventDefault();
          if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
          } else {
            router.push("/");
          }
        }
      }
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, [spotlightOpen, infoModal, pathname, router]);

  /**
   * Radial Light-Beam Theme Transition:
   * Expands outward smoothly from the exact Sun/Moon button coordinates across the viewport.
   */
  const toggleTheme = (origin?: ThemeOrigin) => {
    const nextTheme: "light" | "dark" = theme === "light" ? "dark" : "light";
    const reduced =
      seniorMode ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const x = origin?.clientX ?? (typeof window !== "undefined" ? window.innerWidth - 44 : 0);
    const y = origin?.clientY ?? 34;

    if (typeof document === "undefined" || reduced) {
      setTheme(nextTheme);
      return;
    }

    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    document.documentElement.style.setProperty("--theme-x", `${x}px`);
    document.documentElement.style.setProperty("--theme-y", `${y}px`);
    document.documentElement.style.setProperty("--theme-r", `${Math.ceil(maxRadius)}px`);

    setBeamSweep({ x, y, toTheme: nextTheme, key: Date.now() });
    window.setTimeout(() => setBeamSweep(null), 650);

    const docAny = document as any;
    if (typeof docAny.startViewTransition === "function") {
      docAny.startViewTransition(() => {
        document.documentElement.setAttribute("data-theme", nextTheme);
        setTheme(nextTheme);
      });
    } else {
      document.documentElement.setAttribute("data-theme", nextTheme);
      setTheme(nextTheme);
    }
  };

  const pushHistory = (label: string, href: string) => {
    setSessionHistory((prev) => {
      const next: EphemeralHistoryItem = {
        id: `${Date.now()}`,
        label,
        href,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      return [next, ...prev.filter((i) => i.label !== label)].slice(0, 8);
    });
  };

  const wipeSession = () => {
    setSessionHistory([]);
  };

  const triggerInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setInfoModal("install");
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        lang,
        setLang,
        toggleLang: () => setLang((l) => (l === "en" ? "hi" : "en")),
        t: getDict(lang),
        seniorMode,
        toggleSeniorMode: () => setSeniorMode((s) => !s),
        airGappedMode,
        toggleAirGappedMode: () => setAirGappedMode((a) => !a),
        spotlightOpen,
        setSpotlightOpen,
        infoModal,
        setInfoModal,
        sessionHistory,
        pushHistory,
        wipeSession,
        triggerInstallPWA,
      }}
    >
      <MotionConfig reducedMotion={seniorMode ? "always" : "user"}>
        {children}
        {beamSweep && (
          <div
            key={beamSweep.key}
            aria-hidden="true"
            className="theme-light-halo pointer-events-none fixed inset-0 z-[9999]"
            style={{
              background:
                beamSweep.toTheme === "light"
                  ? `radial-gradient(circle at ${beamSweep.x}px ${beamSweep.y}px, rgba(255, 244, 214, 0.42) 0%, rgba(227, 169, 79, 0.16) 28%, transparent 62%)`
                  : `radial-gradient(circle at ${beamSweep.x}px ${beamSweep.y}px, rgba(74, 222, 128, 0.18) 0%, rgba(17, 17, 16, 0.25) 30%, transparent 64%)`,
            }}
          />
        )}
      </MotionConfig>
    </AppContext.Provider>
  );
}

export function useAppShell(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppShell must be used inside AppProvider");
  return ctx;
}
