import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Indian Insurance ₹ Calculators — Room-Rent Cut, LIC IRR, HLV & BGR",
  description:
    "6 interactive Indian insurance calculators: Health Room-Rent Proportionate Deduction, Motor Flood Hydrostatic Lock, LIC/Endowment IRR Exit, Corporate GHI Super Top-Up Gap, Ideal Pure Term Cover (HLV), and Bharat Griha Raksha Home Rebuilding.",
  alternates: { canonical: "/tools/simulators" },
};

export default function SimulatorsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
