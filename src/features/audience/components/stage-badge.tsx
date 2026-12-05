import { cn } from "@/lib/utils";

import {
  type LifecycleStage,
  stageMeta,
  type StageTone,
} from "../utils/lifecycle";

/**
 * Lifecycle stage pill (v2.7 audience migration, step 2). The single most
 * scannable thing about a contact row: a toned label from the derived stage.
 * Tones use subtle tints so a table of them reads at a glance without shouting.
 */

const TONE_CLASS: Record<StageTone, string> = {
  new: "bg-info-bg text-info",
  good: "bg-success-bg text-success",
  warn: "bg-warning-bg text-warning",
  bad: "bg-error-bg text-error",
};

export interface StageBadgeProps {
  stage: LifecycleStage;
  className?: string;
}

export function StageBadge({ stage, className }: StageBadgeProps) {
  const meta = stageMeta(stage);
  return (
    <span
      title={meta.description}
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASS[meta.tone],
        className
      )}
    >
      {meta.label}
    </span>
  );
}
