import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Existing & Office Policy X-Ray — Private Indian Policy Scanner",
  description:
    "Scan your existing Health, Motor, LIC/Endowment, or Corporate Group Health (GHI) policy PDF locally in your browser. Masks personal IDs automatically and highlights hidden room-rent caps, co-pay traps, and Hold/Port/Exit advice.",
  alternates: { canonical: "/tools/xray" },
};

export default function XRayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
