import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Supreme Court Insurance Rulings, Dispute Analyzer & IRDAI Playbooks",
  description:
    "Search landmark Supreme Court, High Court, and NCDRC insurance rulings, evaluate your claim rejection strength for the free Insurance Ombudsman (up to ₹50L), draft 3-tier escalation notices, and follow IRDAI Market Pulse & Playbooks.",
  alternates: { canonical: "/tools/legal" },
};

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
