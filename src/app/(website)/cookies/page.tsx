import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { CookiesPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/cookies", {
  title: "Cookie Policy",
  description:
    "How OnchainSuite uses cookies and similar technologies under PECR and UK GDPR.",
});

export default function Page() {
  return (
    <NsStandalone>
      <CookiesPage />
    </NsStandalone>
  );
}
