import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://whatsinpolicy.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = [
    { path: "", priority: 1.0, freq: "weekly" as const },
    { path: "/tools/recommend", priority: 0.95, freq: "weekly" as const },
    { path: "/tools/xray", priority: 0.9, freq: "weekly" as const },
    { path: "/tools/simulators", priority: 0.9, freq: "monthly" as const },
    { path: "/tools/insurers", priority: 0.9, freq: "weekly" as const },
    { path: "/tools/schemes", priority: 0.9, freq: "weekly" as const },
    { path: "/tools/legal", priority: 0.9, freq: "weekly" as const },
  ];
  return routes.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));
}
