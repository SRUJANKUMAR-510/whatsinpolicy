import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare & Buy Indian Insurance Without Phone Number or Spam",
  description:
    "Compare IRDAI-licensed Health, Term Life, Motor & EV, Travel, Home (Bharat Griha Raksha), and Jewellery insurance plans by real Indian underwriting needs and budget—with 0 spam calls and zero commissions.",
  alternates: { canonical: "/tools/recommend" },
};

export default function RecommendLayout({ children }: { children: React.ReactNode }) {
  return children;
}
