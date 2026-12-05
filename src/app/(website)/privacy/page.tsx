import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { PrivacyPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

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
