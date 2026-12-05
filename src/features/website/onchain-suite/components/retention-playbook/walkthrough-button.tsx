"use client";

import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { NEXT_STEP, UI } from "@/onchain-suite-website/data/retention-playbook";
import {
  trackPlaybookEvent,
  type WalkthroughSource,
} from "@/onchain-suite-website/utils/playbook-analytics";
import { hugeicon } from "@/shared/components/common/hugeicon";

const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");

/**
 * "Book a walkthrough" link to the Cal.com booking page. The site's Cal.com
 * handler opens its booking modal in place for that link and forwards
 * `source`, the same tagging the footer links use.
 */
const SIZES = {
  compact: "btn solid",
  hero: "btn solid lg",
};

export function WalkthroughButton({
  section,
  size = "compact",
}: {
  section: WalkthroughSource;
  size?: keyof typeof SIZES;
}) {
  const href = `${NEXT_STEP.href}?source=retention_playbook_${section.replace(/-/g, "_")}`;
  return (
    <Link
      href={href}
      className={SIZES[size]}
      onClick={() =>
        trackPlaybookEvent({
          name: "retention_playbook_walkthrough_click",
          section,
        })
      }
    >
      {UI.bookWalkthrough}
      <ArrowRightIcon className="rp-icon-sm" aria-hidden="true" />
    </Link>
  );
}
