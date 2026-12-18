import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Central, State, LIC, Indian Post (PLI/RPLI) & PPP Insurance Schemes",
  description:
    "Search verified Central Government (PM-JAY, PMSBY, PMJJBY), 14+ State Government health schemes, LIC public plans, Indian Post PLI/RPLI, and Public-Private Partnership (PPP) insurance schemes with honest coverage gaps and official portals.",
  alternates: { canonical: "/tools/schemes" },
};

export default function SchemesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
