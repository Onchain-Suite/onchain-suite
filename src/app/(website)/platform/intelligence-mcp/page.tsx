import type { Metadata } from "next";

import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import { McpPage } from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/platform/intelligence-mcp", {
  title: "Intelligence MCP: ask your on-chain data in plain English",
  description:
    "Ask your app and contract data a question in plain English. The Intelligence MCP turns your question into a query across both lanes, no SQL required.",
});

export default function Page() {
  return (
    <NsStandalone>
      <McpPage />
    </NsStandalone>
  );
}
