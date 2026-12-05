import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  COMPARE_BY_SLUG,
  COMPARE_SLUGS,
} from "@/features/website/onchain-suite/components/site/compare-meta";
import { NsComparePage } from "@/features/website/onchain-suite/components/site/ns-compare-page";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

// Only the known competitors render; any other slug 404s.
export const dynamicParams = false;

export function generateStaticParams() {
  return COMPARE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const c = COMPARE_BY_SLUG[slug];
  if (!c) return { title: "Comparison" };
  // The other tool's name first, because that is what the searcher typed.
  // "absolute" stops the layout's " · OnchainSuite" template being added on top
  // (the live title read "OnchainSuite vs Customer.io · OnchainSuite · OnchainSuite").
  return pageMeta(`/compare/${slug}`, {
    title: { absolute: `${c.name} vs OnchainSuite for blockchain companies` },
    description: c.description,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!COMPARE_BY_SLUG[slug]) notFound();
  return <NsComparePage slug={slug} />;
}
