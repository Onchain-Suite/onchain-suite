import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { DataPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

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
