import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Indian Insurers Track Record — IRDAI Count CSR vs Amount Paid",
  description:
    "Compare every major IRDAI-licensed General, Standalone Health, and Life insurer in India side by side on Count CSR vs Amount Paid Ratio, Complaints per 10,000 claims, Solvency, and 3-year trends.",
  alternates: { canonical: "/tools/insurers" },
};

export default function InsurersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
