"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

interface InfoTipProps {
  label: string;
  body: string;
  example?: string;
}

/**
 * Accessible hover + tap tooltip for Indian insurance terms (NCB %, IDV,
 * Nominee Payout Mode, Zone 1/2/3, Reconstruction Cost, Parent/Homemaker income, etc.).
 * Works smoothly on desktop hover/focus AND iOS/Android touch tap.
 */
export function InfoTip({ label, body, example }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipId = useId();

  useEffect(() => {
    if (!open) return;
    const onDocPointer = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocPointer);
    document.addEventListener("touchstart", onDocPointer, { passive: true });
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDocPointer);
      document.removeEventListener("touchstart", onDocPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Help: ${label}`}
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-muted transition-colors hover:bg-sage/15 hover:text-sage focus:outline-none focus:ring-2 focus:ring-sage/40"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="pointer-events-auto absolute bottom-full left-0 z-50 mb-2 w-64 max-w-[82vw] rounded-2xl border border-hairline bg-surface p-3 text-left text-xs leading-relaxed text-ink shadow-xl sm:left-1/2 sm:w-72 sm:-translate-x-1/2"
        >
          <span className="block font-semibold text-ink">{label}</span>
          <span className="mt-1 block font-normal text-muted">{body}</span>
          {example && (
            <span className="mt-1.5 block rounded-lg bg-elevated px-2 py-1 font-normal text-[11px] text-sage">
              {example}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
