import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { HypothesisPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/hypothesis", {
  title: "Our hypothesis",
  description:
    "The most important things your users do happen on-chain, and the tools you use to talk to them cannot see it. This is our case for changing that.",
});

export default function Page() {
  return (
    <NsStandalone>
      <HypothesisPage />
    </NsStandalone>
  );
}
