import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { SegmentsPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/platform/segments", {
  title: "Segments: find wallets that went quiet",
  description:
    "Describe an audience in a sentence and get the rules back. Segments turn what customers do in your app and on-chain into an audience you can send to.",
});

export default function Page() {
  return (
    <NsStandalone>
      <SegmentsPage />
    </NsStandalone>
  );
}
