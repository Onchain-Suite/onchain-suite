import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { ReferPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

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
