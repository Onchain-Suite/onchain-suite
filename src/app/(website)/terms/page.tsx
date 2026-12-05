import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { TermsPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/terms", {
  title: "Terms of Service",
  description:
    "The agreement for access to and use of the OnchainSuite platform.",
});

export default function Page() {
  return (
    <NsStandalone>
      <TermsPage />
    </NsStandalone>
  );
}
