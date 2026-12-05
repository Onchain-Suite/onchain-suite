import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { SegmentsPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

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
