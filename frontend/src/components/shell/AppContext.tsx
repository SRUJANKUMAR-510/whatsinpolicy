"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";

export interface EphemeralHistoryItem {
  id: string;
  label: string;
  href: string;
  timestamp: string;
}

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  seniorMode: boolean;
  toggleSeniorMode: () => void;
  airGappedMode: boolean;
  toggleAirGappedMode: () => void;
  spotlightOpen: boolean;
  setSpotlightOpen: (open: boolean) => void;
  infoModal: "sponsor" | "donate" | null;
  setInfoModal: (m: "sponsor" | "donate" | null) => void;
  sessionHistory: EphemeralHistoryItem[];
  pushHistory: (label: string, href: string) => void;
  wipeSession: () => void;
  triggerInstallPWA: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

/* eslint-disable @typescript-eslint/no-explicit-any */
export function AppProvider({ children }: { children: React.ReactNode }) {
  // Editorial Paper Daylight default with Warm Obsidian Dark toggle
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [seniorMode, setSeniorMode] = useState(false);
  const [airGappedMode, setAirGappedMode] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<"sponsor" | "donate" | null>(null);
  const [sessionHistory, setSessionHistory] = useState<EphemeralHistoryItem[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-senior", seniorMode ? "true" : "false");
  }, [seniorMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
        setInfoModal(null);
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
  }, []);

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
      alert(
        "Install WhatsInPolicy as an App:\n\n• Desktop Chrome/Edge: Click the Install icon on the right side of your address bar.\n• Mobile Safari/Chrome: Tap Share / Menu → 'Add to Home Screen'."
      );
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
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
      <MotionConfig reducedMotion={seniorMode ? "always" : "user"}>{children}</MotionConfig>
    </AppContext.Provider>
  );
}

export function useAppShell(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppShell must be used inside AppProvider");
  return ctx;
}
