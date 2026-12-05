import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { SubprocessorsPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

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
