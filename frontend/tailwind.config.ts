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
        hoverwash: channel("--bg-hover"),
        ink: channel("--text-primary"),
        muted: channel("--text-secondary"),
        subtle: channel("--text-muted"),
        hairline: "var(--border-hairline)",
        accent: channel("--accent-sage"),
        sage: channel("--accent-sage"),
        copper: channel("--accent-copper"),
        verdict: {
          green: channel("--verdict-green"),
          amber: channel("--verdict-amber"),
          red: channel("--verdict-red"),
        },
      },
      borderRadius: {
        "2.5xl": "1.125rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        editorial: "var(--shadow-editorial)",
        apple: "var(--shadow-editorial)",
        specular: "inset 0 1px 0 0 var(--specular-top)",
        pill: "var(--shadow-pill)",
      },
      fontFamily: {
        serif: [
          '"EB Garamond"',
          '"Iowan Old Style"',
          '"Palatino Linotype"',
          '"Book Antiqua"',
          "Georgia",
          "serif",
        ],
        sans: [
          '"DM Sans"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          '"Geist Mono"',
          '"JetBrains Mono"',
          '"Cascadia Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
