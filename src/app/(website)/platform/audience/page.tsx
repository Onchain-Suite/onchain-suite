import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { AudiencePage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/platform/audience", {
  title: "Audience: one CRM record per wallet",
  description:
    "Every wallet, email and app account on one customer record. Audience brings your lists, your product and your contracts together.",
});

export default function Page() {
  return (
    <NsStandalone>
      <AudiencePage />
    </NsStandalone>
  );
}
