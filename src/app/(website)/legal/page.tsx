import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { LegalPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/legal", {
  title: "Legal",
  description:
    "Terms of Service, Privacy Policy, Data Processing Agreement, Sub-processors and Cookie Policy for OnchainSuite.",
});

export default function Page() {
  return (
    <NsStandalone>
      <LegalPage />
    </NsStandalone>
  );
}
