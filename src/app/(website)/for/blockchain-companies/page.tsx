import type { Metadata } from "next";

import { NsStandalone } from "@/website/components/site/ns-standalone";
import { BlockchainCompanies } from "@/website/components/site/site-bundle";
import { pageMeta } from "@/website/config/page-meta";

export const metadata: Metadata = pageMeta("/for/blockchain-companies", {
  title: "Retention for blockchain companies",
  description:
    "OnchainSuite reads what customers do in your app and what their wallets do on-chain, adds how they respond to your messages, and answers in plain English.",
});

export default function Page() {
  return (
    <NsStandalone>
      <BlockchainCompanies />
    </NsStandalone>
  );
}
