import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { ReferPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/refer", {
  title: "Refer a team or become an agency partner",
  description:
    "Introduce a team that should be using OnchainSuite, or become an agency partner and run OnchainSuite for the companies you work with.",
});

export default function Page() {
  return (
    <NsStandalone>
      <ReferPage />
    </NsStandalone>
  );
}
