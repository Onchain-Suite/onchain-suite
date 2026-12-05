import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { MainstreamCompanies } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/for/mainstream-companies", {
  title: "OnchainSuite for mainstream companies",
  description:
    "OnchainSuite joins what customers do in your product with how they respond to your emails, so your team can find who needs a message. From $7.98 a month.",
});

export default function Page() {
  return (
    <NsStandalone>
      <MainstreamCompanies />
    </NsStandalone>
  );
}
