import { memo } from "react";

import { MISSING } from "@/utils/number-format";

import type { LineQuote } from "@/billing/contracts";
import {
  parseVolumeInput,
  type SliderBounds,
  usd,
} from "@/billing/utils/plan-picker-state";

interface PlanPriceHeaderProps {
  selection: "suite" | "send";
  isEmptySuite: boolean;
  priceText: string;
  quote: LineQuote | undefined;
  headlineAnnual: number | null;
  units: number;
  bounds: SliderBounds;
  onUnitsChange: (units: number) => void;
}

/** Headline price, plan label and the typed size input. */
export const PlanPriceHeader = memo(function PlanPriceHeader({
  selection,
  isEmptySuite,
  priceText,
  quote,
  headlineAnnual,
  units,
  bounds,
  onUnitsChange,
}: PlanPriceHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-foreground">
            {priceText}
            {priceText === MISSING ? (
              <span className="sr-only">No data</span>
            ) : null}
          </span>
          {!isEmptySuite && priceText !== MISSING ? (
            <span className="text-sm text-muted-foreground">/mo</span>
          ) : null}
          {!isEmptySuite && quote ? (
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-link">
              {quote.planLabel}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {isEmptySuite ? (
            "Free until you import contacts - you start on pay-as-you-go."
          ) : (
            <>
              {quote?.planLabel ?? "…"} with{" "}
              <span className="font-medium text-foreground">
                {units.toLocaleString()}
              </span>{" "}
              {selection === "send" ? "subscribers" : "contacts"}
              {headlineAnnual ? ` · ${usd(headlineAnnual)}/yr` : ""}
            </>
          )}
        </p>
      </div>
      <label className="text-right">
        <span className="mb-1 block text-xs text-muted-foreground">
          {selection === "send" ? "Subscribers" : "Contacts"}
        </span>
        <input
          type="number"
          min={bounds.min}
          max={bounds.inputMax}
          value={units}
          onChange={(e) =>
            onUnitsChange(parseVolumeInput(e.target.value, bounds))
          }
          className="h-9 w-32 rounded-lg border border-border bg-background px-3 text-right text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </label>
    </div>
  );
});
