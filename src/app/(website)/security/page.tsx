import type { Metadata } from "next";

import { SecurityPage } from "@/website/components/landing/v2/security-page";
import { pageMeta } from "@/website/config/page-meta";

export const metadata: Metadata = pageMeta("/security", {
  title: "Security",
  description:
    "How to spot a phishing attempt, what OnchainSuite will never ask you for, and how to secure your account and wallet.",
});

export default function Page() {
  return <SecurityPage />;
}
