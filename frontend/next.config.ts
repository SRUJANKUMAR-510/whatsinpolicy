import type { NextConfig } from "next";

const DEFAULT_PUBLIC_TURNSTILE_SITE_KEY = "0x4AAAAAAG640KuUxjCU4unB";

function resolveTurnstileSiteKey(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    process.env.TURNSTILE_SITE_KEY,
  ];
  for (const raw of candidates) {
    const val = (raw || "").trim();
    if (/^0x4[0-9A-Za-z_-]{16,}$/.test(val)) {
      return val;
    }
  }
  return DEFAULT_PUBLIC_TURNSTILE_SITE_KEY;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: resolveTurnstileSiteKey(),
  },
  eslint: {
    // Lint runs separately in CI; keep production builds deterministic.
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
