import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { DataPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/platform/data", {
  title: "How we use data",
  description:
    "We read the two lanes your customers leave a record in, join them into one record per person, and never hold funds or private keys.",
});

export default function Page() {
  return (
    <NsStandalone>
      <DataPage />
    </NsStandalone>
  );
}
