import type { Metadata } from "next";

import { NsShell } from "@/website/components/site/ns-shell";
import { SupportBody } from "@/website/components/support/support-body";
import { pageMeta } from "@/website/config/page-meta";

export const metadata: Metadata = pageMeta("/support", {
  title: "Support",
  description:
    "Get help with OnchainSuite: email support, the documentation, security and privacy contacts, and help connecting HubSpot, Slack, Klaviyo and other integrations.",
});

export default function Page() {
  return (
    <NsShell>
      <SupportBody />
    </NsShell>
  );
}
