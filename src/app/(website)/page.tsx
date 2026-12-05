import type { Metadata } from "next";

import { NsHome } from "@/features/website/onchain-suite/components/site/ns-home";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

// Title and description come from the root layout's defaults; this only adds
// the homepage's own canonical and og:url.
export const metadata: Metadata = pageMeta("/");

export default function Home() {
  return <NsHome />;
}
