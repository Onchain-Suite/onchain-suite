import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import {
  clampExtraSeats,
  MAX_EXTRA_SEATS,
  SEAT_PRICE_USD,
} from "@/billing/seat-pricing";
import { usd } from "@/billing/utils/plan-picker-state";

const MinusIcon = hugeicon(MinusSignIcon, "MinusIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface SeatStepperProps {
  includedSeats: number;
  extraSeats: number;
  /** Monthly $ for the extra seats alone, from the quote. */
  seatMonthlyPrice: number | undefined;
  onExtraSeatsChange: (update: (seats: number) => number) => void;
}

const removeSeat = (s: number) => clampExtraSeats(s - 1);
const addSeat = (s: number) => clampExtraSeats(s + 1);

/**
 * Extra team seats - a delta above the tier's included count. The cost is
 * folded into the headline total by the quote.
 */
export const SeatStepper = memo(function SeatStepper({
  includedSeats,
  extraSeats,
  seatMonthlyPrice,
  onExtraSeatsChange,
}: SeatStepperProps) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">Team seats</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {includedSeats} included · extra seats {usd(SEAT_PRICE_USD)}
          /mo each
          {extraSeats > 0 && seatMonthlyPrice
            ? ` · +${usd(seatMonthlyPrice)}/mo`
            : ""}
        </p>
      </div>
      <div className="flex items-center rounded-lg border border-border">
        <button
          type="button"
          aria-label="Remove a seat"
          disabled={extraSeats <= 0}
          onClick={() => onExtraSeatsChange(removeSeat)}
          className="flex size-9 items-center justify-center rounded-l-lg text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <MinusIcon className="size-4" aria-hidden="true" />
        </button>
        <span className="w-12 text-center text-sm font-medium tabular-nums text-foreground">
          {includedSeats + extraSeats}
        </span>
        <button
          type="button"
          aria-label="Add a seat"
          disabled={extraSeats >= MAX_EXTRA_SEATS}
          onClick={() => onExtraSeatsChange(addSeat)}
          className="flex size-9 items-center justify-center rounded-r-lg text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <PlusIcon className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});
