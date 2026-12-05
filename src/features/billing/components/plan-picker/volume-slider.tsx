import { memo } from "react";

import { SEND_MAX } from "@/billing/constants/plan-picker";
import { clamp, type SliderBounds } from "@/billing/utils/plan-picker-state";

interface VolumeSliderProps {
  selection: "suite" | "send";
  units: number;
  bounds: SliderBounds;
  sliderPct: number;
  isCustomVolume: boolean;
  subscribers: number;
  onUnitsChange: (units: number) => void;
}

/** The size slider, plus the note shown past the Send slider ceiling. */
export const VolumeSlider = memo(function VolumeSlider({
  selection,
  units,
  bounds,
  sliderPct,
  isCustomVolume,
  subscribers,
  onUnitsChange,
}: VolumeSliderProps) {
  return (
    <>
      <input
        type="range"
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        value={clamp(units, bounds.min, bounds.max)}
        onChange={(e) => onUnitsChange(Number(e.target.value))}
        aria-label={selection === "send" ? "Subscribers" : "Contacts"}
        className="mt-4 w-full"
        style={{
          accentColor: "var(--primary)",
          background: `linear-gradient(90deg, var(--primary) ${sliderPct}%, var(--border) ${sliderPct}%)`,
        }}
      />

      {/* Custom volume: past the 500k slider ceiling the Subscribers input
          takes an exact number and the quote above prices it. */}
      {isCustomVolume ? (
        <p className="mt-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
          Custom volume:{" "}
          <span className="font-medium text-foreground">
            {subscribers.toLocaleString()} subscribers
          </span>
          , above the {SEND_MAX.toLocaleString()} slider ceiling. Type an exact
          amount in the Subscribers field; the price above updates at the same
          per-subscriber rate.
        </p>
      ) : null}
    </>
  );
});
