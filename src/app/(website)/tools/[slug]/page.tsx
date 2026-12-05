import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { FC } from "react";

import { isToolSlug, TOOL_SLUGS, type ToolSlug } from "./tool-slugs";
import { NsStandalone } from "@/features/website/onchain-suite/components/site/ns-standalone";
import {
  ChurnCalculatorPage,
  DormantPage,
  LtvCalculatorPage,
  ReachabilityPage,
  WalletChurnRatePage,
} from "@/features/website/onchain-suite/components/site/site-bundle";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const dynamicParams = false;

interface ToolDef {
  name: string;
  description: string;
  Component: FC;
}

/** Free-tool calculators keyed by slug: one entry per slug in tool-slugs.ts. */
const TOOLS: Record<ToolSlug, ToolDef> = {
  "churn-calculator": {
    name: "Wallet churn cost calculator",
    description:
      "What the wallets you lose each month cost you in revenue over a year.",
    Component: ChurnCalculatorPage,
  },
  "ltv-calculator": {
    name: "Wallet lifetime value calculator",
    description:
      "Lifetime value per wallet, and how much it rises when retention improves.",
    Component: LtvCalculatorPage,
  },
  "wallet-churn-rate": {
    name: "Wallet churn rate calculator",
    description:
      "One cohort over one period, then the compounding annual rate and the wallet lifespan it implies.",
    Component: WalletChurnRatePage,
  },
  "wallet-reachability-score": {
    name: "Wallet reachability score",
    description:
      "How much of your base you can message by email, in-app and socials, with each person counted once.",
    Component: ReachabilityPage,
  },
  "dormant-wallet-reactivation": {
    name: "Dormant wallet reactivation calculator",
    description:
      "Put a number on the revenue sitting in the wallets that stopped showing up.",
    Component: DormantPage,
  },
};

export function generateStaticParams() {
  return TOOL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = isToolSlug(slug) ? TOOLS[slug] : undefined;
  if (!tool) return { title: "Free tools" };
  return pageMeta(`/tools/${slug}`, {
    title: tool.name,
    description: tool.description,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = isToolSlug(slug) ? TOOLS[slug] : undefined;
  if (!tool) notFound();
  const { Component } = tool;
  return (
    <NsStandalone>
      <Component />
    </NsStandalone>
  );
}
