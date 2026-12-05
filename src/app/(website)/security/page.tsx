import type { Metadata } from "next";

import { SecurityPage } from "@/features/website/onchain-suite/components/landing/v2/security-page";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/security", {
  title: "Security",
  description:
    "How to spot a phishing attempt, what OnchainSuite will never ask you for, and how to secure your account and wallet.",
});

export default function Page() {
  return <SecurityPage />;
}
