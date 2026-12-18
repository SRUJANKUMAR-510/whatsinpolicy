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

/**
 * Configurable redirection URLs for ethical non-insurer sponsorship & community donations.
 * Override anytime via Vercel Environment Variables (`NEXT_PUBLIC_SPONSOR_URL`, `NEXT_PUBLIC_DONATE_URL`)
 * with zero code edits (e.g., Razorpay Payment Page, Buy Me a Coffee, GitHub Sponsors, or Sponsor Form).
 */
export const SPONSOR_REDIRECT_URL = (
  process.env.NEXT_PUBLIC_SPONSOR_URL ||
  "https://github.com/SRUJANKUMAR-510/whatsinpolicy/issues/new?title=Sponsor%20a%20Non-Insurer%20Slot%20on%20WhatsInPolicy&body=Brand%20Name%3A%0AWebsite%3A%0ACategory%20(Non-Insurance%20Only)%3A%0APreferred%20Duration%3A"
).trim();

export const DONATE_REDIRECT_URL = (
  process.env.NEXT_PUBLIC_DONATE_URL ||
  "https://github.com/sponsors/SRUJANKUMAR-510"
).trim();
