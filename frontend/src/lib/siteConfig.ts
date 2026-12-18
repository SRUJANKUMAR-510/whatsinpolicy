/**
 * Single source of truth for the canonical public site URL.
 *
 * When moving from `whatsinpolicy.vercel.app` to a custom domain (e.g. `whatsinpolicy.in`
 * or `whatsinpolicy.app`), simply set `NEXT_PUBLIC_SITE_URL=https://whatsinpolicy.in`
 * in Vercel Project Environment Variables and redeploy — canonical tags, sitemap.xml,
 * robots.txt, OpenGraph metadata, and JSON-LD structured data all switch automatically.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://whatsinpolicy.vercel.app"
)
  .trim()
  .replace(/\/+$/, "");

export const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return "whatsinpolicy.vercel.app";
  }
})();
