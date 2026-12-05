import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { CliffWarning } from "./cliff-warning";
import { PlanIncludedSection } from "./plan-included-section";
import { PlanPriceHeader } from "./plan-price-header";
import { SeatStepper } from "./seat-stepper";
import { TierAnchors } from "./tier-anchors";
import { VolumeSlider } from "./volume-slider";
import type { PlanPickerState } from "@/billing/hooks/use-plan-picker-state";

interface SizedPlanCardProps {
  state: PlanPickerState;
  /** Never "payg": the card is the sized (Suite / Send) view. */
  selection: "suite" | "send";
}

/** Sized plan (Suite / Send): one slider that decides the tier. */
export function SizedPlanCard({ state, selection }: SizedPlanCardProps) {
  const { setContacts, setSubscribers } = state;
  const onUnitsChange = useStableCallback((v: number) => {
    if (selection === "send") setSubscribers(v);
    else setContacts(v);
  });

  return (
    <div className="mt-5 rounded-2xl border border-border bg-card p-5">
      <PlanPriceHeader
        selection={selection}
        isEmptySuite={state.isEmptySuite}
        priceText={state.priceText}
        quote={state.quote}
        headlineAnnual={state.headlineAnnual}
        units={state.units}
        bounds={state.bounds}
        onUnitsChange={onUnitsChange}
      />
      <VolumeSlider
        selection={selection}
        units={state.units}
        bounds={state.bounds}
        sliderPct={state.sliderPct}
        isCustomVolume={state.isCustomVolume}
        subscribers={state.subscribers}
        onUnitsChange={onUnitsChange}
      />
      {selection === "suite" ? <TierAnchors onSelect={setContacts} /> : null}
      {state.nearCliff ? <CliffWarning tier={state.nearCliff} /> : null}
      <PlanIncludedSection
        selection={selection}
        isEmptySuite={state.isEmptySuite}
        resolvedPlan={state.resolvedPlan}
        planLabel={state.quote?.planLabel}
      />
      {!state.isEmptySuite ? (
        <SeatStepper
          includedSeats={state.includedSeats}
          extraSeats={state.extraSeats}
          seatMonthlyPrice={state.quote?.seatMonthlyPrice}
          onExtraSeatsChange={state.setExtraSeats}
        />
      ) : null}
    </div>
  );
}
