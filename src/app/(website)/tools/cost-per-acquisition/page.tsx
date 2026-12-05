import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { CpaPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/tools/cost-per-acquisition", {
  title: "Cost per acquisition calculator",
  description:
    "Spend by channel against wallets that actually transacted, so a connected wallet stops counting as an acquisition.",
});

export default function Page() {
  return (
    <NsStandalone>
      <CpaPage />
    </NsStandalone>
  );
}
