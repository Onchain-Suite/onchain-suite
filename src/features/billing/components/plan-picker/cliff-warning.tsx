import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { LineQuote } from "@/billing/contracts";
import { usd } from "@/billing/utils/plan-picker-state";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

interface CliffWarningProps {
  tier: NonNullable<LineQuote["nextTier"]>;
}

/** Cliff warning near a tier boundary. */
export function CliffWarning({ tier }: CliffWarningProps) {
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-bg px-3 py-2 text-xs text-warning">
      <ExclamationTriangleIcon
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0"
      />
      Crossing {tier.units?.toLocaleString() ?? "the next tier"} contacts moves
      you to {tier.label}
      {tier.stepUp === null ? "." : `, about ${usd(tier.stepUp)}/mo more.`}
    </p>
  );
}
