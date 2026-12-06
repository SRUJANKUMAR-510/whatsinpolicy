import type { Config } from "tailwindcss";

const channel = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        canvas: channel("--bg-canvas"),
        surface: channel("--bg-surface"),
        elevated: channel("--bg-elevated"),
        ink: channel("--text-primary"),
        muted: channel("--text-secondary"),
        subtle: channel("--text-muted"),
        hairline: "var(--border-hairline)",
        accent: channel("--accent-blue"),
        copper: channel("--accent-copper"),
        verdict: {
          green: channel("--verdict-green"),
          amber: channel("--verdict-amber"),
          red: channel("--verdict-red"),
        },
      },
      borderRadius: {
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        apple: "var(--shadow-apple)",
        specular: "inset 0 1px 0 0 var(--specular-top)",
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: ['"SF Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
