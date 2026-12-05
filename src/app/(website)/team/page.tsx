import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { TeamPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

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
