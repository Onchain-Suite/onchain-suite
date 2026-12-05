import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RetentionPlaybookPage } from "@/features/website/onchain-suite/components/retention-playbook/retention-playbook-page";
import { SITE_CONFIG_META } from "@/features/website/onchain-suite/config";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";
import {
  HERO,
  META,
} from "@/features/website/onchain-suite/data/retention-playbook";
import {
  parseCategory,
  playbookPath,
} from "@/features/website/onchain-suite/utils/retention-playbook-params";

// Sales collateral sent to prospects by link: keep it out of search results,
// but give the link a proper preview card when it is pasted into a chat.
export const metadata: Metadata = pageMeta("/retention-playbook", {
  title: META.title,
  description: META.description,
  robots: { index: false, follow: false },
  openGraph: {
    title: HERO.title,
    description: HERO.subtitle,
    siteName: SITE_CONFIG_META.name,
    type: "website",
    images: [{ url: SITE_CONFIG_META.ogImage, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: HERO.title,
    description: HERO.subtitle,
    images: [SITE_CONFIG_META.twitterImage],
  },
});

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Each sector has its own page now. Links already sent with ?category=
  // land on the right one.
  const category = parseCategory(params.category);
  if (category) {
    redirect(playbookPath(category));
  }
  return <RetentionPlaybookPage />;
}
