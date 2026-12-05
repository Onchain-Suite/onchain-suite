import { cn } from "@/lib/utils";

import type { HealthTone } from "@/integrations/utils/developer";

const TONE: Record<HealthTone | "info", string> = {
  success: "bg-success-bg text-success",
  error: "bg-error-bg text-error",
  warning: "bg-warning-bg text-warning",
  info: "bg-info-bg text-info",
  neutral: "bg-tint-hover text-ink-secondary",
};

export interface ToneBadgeProps {
  tone: HealthTone | "info";
  dot?: boolean;
  children: React.ReactNode;
}

/** A status in a word, coloured by what it means. `dot` adds the state dot. */
export function ToneBadge({ tone, dot = false, children }: ToneBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap",
        TONE[tone]
      )}
    >
      {dot ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}
