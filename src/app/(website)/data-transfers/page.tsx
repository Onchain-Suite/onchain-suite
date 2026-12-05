import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { DataTransfersPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/data-transfers", {
  title: "International Data Transfers",
  description:
    "Safeguards for data leaving the UK, including the UK Extension to the EU-US Data Privacy Framework and the UK IDTA.",
});

export default function Page() {
  return (
    <NsStandalone>
      <DataTransfersPage />
    </NsStandalone>
  );
}
