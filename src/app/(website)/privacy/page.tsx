import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { PrivacyPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/privacy", {
  title: "Privacy Policy",
  description:
    "How OnchainSuite collects, uses and protects personal data under UK GDPR and the Data Protection Act 2018.",
});

export default function Page() {
  return (
    <NsStandalone>
      <PrivacyPage />
    </NsStandalone>
  );
}
