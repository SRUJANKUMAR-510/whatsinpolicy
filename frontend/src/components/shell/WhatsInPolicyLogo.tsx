"use client";

import React from "react";

/**
 * Custom WhatsInPolicy Brand Emblem:
 * Architectural protection shield framing an inspected policy sheet & warm-amber truth seal.
 * Crisp at every size (24px–64px), adapts automatically to Daylight Paper & Warm Obsidian Dark.
 */
export function WhatsInPolicyLogo({
  size = 34,
  showWordmark = true,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  const gradId = React.useId();
  return (
    <span className="inline-flex items-center gap-2 select-none sm:gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgb(var(--accent-sage))" stopOpacity="0.18" />
            <stop offset="100%" stopColor="rgb(var(--accent-copper))" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        {/* Outer Shield Crest */}
        <path
          d="M20 3.2L33.5 8.1V19.2C33.5 27.6 27.9 33.9 20 36.8C12.1 33.9 6.5 27.6 6.5 19.2V8.1L20 3.2Z"
          fill={`url(#${gradId})`}
          stroke="rgb(var(--accent-sage))"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Inner Policy Sheet Silhouette */}
        <path
          d="M14.5 11.8H22.2L25.5 15.1V26.2C25.5 27.1 24.8 27.8 23.9 27.8H14.5C13.6 27.8 12.9 27.1 12.9 26.2V13.4C12.9 12.5 13.6 11.8 14.5 11.8Z"
          fill="rgb(var(--bg-elevated))"
          stroke="rgb(var(--accent-sage))"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Clause Lines */}
        <line x1="15.8" y1="16.5" x2="21.5" y2="16.5" stroke="rgb(var(--text-secondary))" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="15.8" y1="20.1" x2="22.6" y2="20.1" stroke="rgb(var(--text-secondary))" strokeWidth="1.5" strokeLinecap="round" />
        {/* Warm Amber Verified Truth Check Seal */}
        <circle cx="25.8" cy="25.8" r="6.4" fill="rgb(var(--accent-sage))" stroke="rgb(var(--bg-elevated))" strokeWidth="1.6" />
        <path
          d="M23.1 25.8L25.0 27.7L28.7 23.9"
          stroke="rgb(var(--accent-copper))"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-serif text-[17.5px] font-semibold tracking-tight text-ink sm:text-[20px]">
          WhatsIn<span className="text-sage">Policy</span>
        </span>
      )}
    </span>
  );
}
