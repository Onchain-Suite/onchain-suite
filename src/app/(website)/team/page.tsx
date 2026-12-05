import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { TeamPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/team", {
  title: "Team",
  description:
    "The team building OnchainSuite - the lifecycle intelligence and retention layer for Web3.",
});

export default function Page() {
  return (
    <NsStandalone>
      <TeamPage />
    </NsStandalone>
  );
}
