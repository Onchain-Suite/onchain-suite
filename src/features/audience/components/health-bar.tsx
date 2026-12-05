import type { ReactElement } from "react";

import { getHealthBarColor } from "@/audience/utils/health-color";

export interface HealthBarProps {
  score: number | null;
  className?: string;
}

/**
 * Contact health indicator: a fixed-height, rounded track (`bg-muted`) with
 * a tier-colored fill. Exposes the score to assistive tech via `role="meter"`
 * and an aria-label.
 */
export function HealthBar({ score, className }: HealthBarProps): ReactElement {
  const clamped =
    typeof score === "number" && Number.isFinite(score)
      ? Math.max(0, Math.min(100, Math.round(score)))
      : null;
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped ?? undefined}
      aria-label={
        clamped !== null
          ? `Health score ${clamped} out of 100`
          : "Health score not available"
      }
      className={`h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted ${className ?? ""}`}
    >
      <div
        className={`h-full rounded-full ${getHealthBarColor(clamped ?? 0)}`}
        style={{ width: `${clamped ?? 0}%` }}
      />
    </div>
  );
}
