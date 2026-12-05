import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { SubprocessorsPage } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

export const metadata: Metadata = pageMeta("/subprocessors", {
  title: "Sub-processors",
  description: "The third parties OnchainSuite engages to provide the service.",
});

export default function Page() {
  return (
    <NsStandalone>
      <SubprocessorsPage />
    </NsStandalone>
  );
}
