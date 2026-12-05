import type { Metadata } from "next";

import { NsCompareHub } from "@/features/website/onchain-suite/components/site/ns-compare-hub";
import { pageMeta } from "@/features/website/onchain-suite/config/page-meta";

export const metadata: Metadata = pageMeta("/compare", {
  // OP-04: name the tools people search for. Absolute, because the title
  // already says OnchainSuite and the "%s · OnchainSuite" template would repeat it.
  title: {
    absolute: "OnchainSuite vs Customer.io, Klaviyo, Formo and more",
  },
  description:
    "How OnchainSuite compares to Customer.io, Braze, SendGrid, Formo, Galxe and other messaging, analytics and growth tools for on-chain retention.",
});

export default function Page() {
  return <NsCompareHub />;
}
