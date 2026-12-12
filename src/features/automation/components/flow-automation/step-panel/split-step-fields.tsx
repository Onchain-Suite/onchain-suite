"use client";

import { PropertySelect } from "../property-select";
import { Field } from "./panel-ui";
import { VariantRows } from "./split/variant-rows";
import {
  WINNER_HINT_DEFAULT,
  WINNER_HINT_OPENS,
} from "@/automation/constants/split-step";
import {
  winnerMetricChoice,
  winnerMetricOptions,
  winnerMetricPatch,
} from "@/automation/utils/split-report";
import { splitVariants } from "@/automation/utils/split-variants";

export type { SplitVariant } from "@/automation/types/split-step";

export interface SplitStepFieldsProps {
  data: Record<string, unknown>;
  /** The journey has a goal, which makes goal conversions the default. */
  hasGoal: boolean;
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * A/B split: one row per variant, with its share (weights are relative), and
 * which number picks the winner in the journey report. That choice only
 * changes the report; traffic is never re-weighted.
 */
export function SplitStepFields({
  data,
  hasGoal,
  onChange,
}: SplitStepFieldsProps) {
  return (
    <>
      <VariantRows
        variants={splitVariants(data.variants)}
        onChange={(next) => onChange({ variants: next })}
      />
      <Field
        label="Pick the winner by"
        hint={
          data.winnerMetric === "opens"
            ? WINNER_HINT_OPENS
            : WINNER_HINT_DEFAULT
        }
      >
        <PropertySelect
          value={winnerMetricChoice(data.winnerMetric)}
          options={winnerMetricOptions(hasGoal)}
          onChange={(next) => onChange(winnerMetricPatch(next))}
        />
      </Field>
    </>
  );
}
