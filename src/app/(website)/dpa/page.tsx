import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { DpaPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

export const metadata: Metadata = pageMeta("/dpa", {
  title: "Data Processing Agreement",
  description:
    "Article 28 terms for the data OnchainSuite processes on your behalf, plus our technical and organisational security measures.",
});

export default function Page() {
  return (
    <NsStandalone>
      <DpaPage />
    </NsStandalone>
  );
}
