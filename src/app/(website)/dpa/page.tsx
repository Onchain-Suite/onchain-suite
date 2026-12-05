import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { DpaPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/dpa", {
  title: "Data Processing Agreement",
  description:
    "Article 28 terms for the data OnchainSuite processes on your behalf, plus our technical and organisational security measures.",
});

export default function Page() {
  return (
    <NsStandalone>
      <DpaPage />
    </NsStandalone>
  );
}
