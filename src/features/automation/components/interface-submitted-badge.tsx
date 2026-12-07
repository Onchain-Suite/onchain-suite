import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

export interface InterfaceSubmittedBadgeProps {
  eventCount: number;
}

/** The "this address is covered" marker for a contract row. */
export function InterfaceSubmittedBadge({
  eventCount,
}: InterfaceSubmittedBadgeProps) {
  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-medium text-success"
      title={`Interface submitted: ${eventCount} event${
        eventCount === 1 ? "" : "s"
      } named`}
    >
      <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden />
      ABI
    </span>
  );
}
