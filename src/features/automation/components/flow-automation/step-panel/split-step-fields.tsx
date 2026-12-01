"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";

import { isJsonObject } from "@/lib/utils";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PropertySelect,
} from "../property-select";
import { PanelField } from "./panel-field";
import { useConditionCatalog } from "@/features/automation/hooks/use-condition-catalog";
import {
  winnerMetricChoice,
  winnerMetricOptions,
  winnerMetricPatch,
} from "@/features/automation/utils/split-report";

/**
 * The A/B split's variants and their relative weights, and which number picks
 * the winner in the journey report. That choice only changes the report;
 * traffic is never re-weighted. It needs a v2.5 backend, so an older one
 * shows only the variants.
 */
export function SplitStepFields({
  selectedNodeData,
  updateSelectedNodeData,
  hasGoal,
}: {
  selectedNodeData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
  /** The journey has a goal, which makes goal conversions the default. */
  hasGoal: boolean;
}) {
  const { supportsConditions } = useConditionCatalog();
  const variants = Array.isArray(selectedNodeData.variants)
    ? (selectedNodeData.variants as unknown[]).map((v) => {
        const r = isJsonObject(v) ? v : {};
        return {
          label: String(r.label ?? ""),
          weight: Number(r.weight) || 0,
        };
      })
    : [];
  const write = (next: { label: string; weight: number }[]) =>
    updateSelectedNodeData({ variants: next });
  const total = variants.reduce((s, v) => s + v.weight, 0) || 0;
  return (
    <div className="space-y-3 rounded-[20px] border border-border bg-card p-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
        Variants
      </div>
      {variants.map((v, i) => (
        <div
          // Variants have no stable id and the inputs
          // are fully controlled (value from state), so
          // an index key is safe here - there is no
          // per-row local state to mismatch on edit.
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          className="flex items-center gap-2"
        >
          <input
            className={PROPERTY_INPUT_CLASS}
            placeholder="Label (e.g. A, holdout)"
            value={v.label}
            onChange={(e) => {
              const n = [...variants];
              n[i] = { ...v, label: e.target.value };
              write(n);
            }}
          />
          <input
            type="number"
            min={0}
            className={`${PROPERTY_INPUT_CLASS} w-20 text-center`}
            value={v.weight}
            onChange={(e) => {
              const n = [...variants];
              n[i] = {
                ...v,
                weight: Math.max(0, Number(e.target.value) || 0),
              };
              write(n);
            }}
          />
          <button
            type="button"
            aria-label={`Remove variant ${v.label || i + 1}`}
            className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => write(variants.filter((_, j) => j !== i))}
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="w-full rounded-xl border border-dashed border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        onClick={() => write([...variants, { label: "", weight: 50 }])}
      >
        + Add variant
      </button>
      <p className={PROPERTY_HINT_CLASS}>
        Weights are relative
        {total > 0 ? ` (total ${total})` : ""}. Label a variant{" "}
        <span className="mono">holdout</span> and leave its branch empty for a
        control group. Assignment is deterministic per contact.
      </p>
      {supportsConditions ? (
        <div className="border-t border-border pt-3">
          <PanelField
            label="Pick the winner by"
            hint={
              selectedNodeData.winnerMetric === "opens"
                ? "Opens can't pick a winner: Apple Mail opens every email it delivers. Choose clicks or goal conversions."
                : "Used by the report to recommend a version. Opens are never used: Apple Mail opens every email it delivers."
            }
          >
            <PropertySelect
              value={winnerMetricChoice(selectedNodeData.winnerMetric)}
              options={winnerMetricOptions(hasGoal)}
              onChange={(next) =>
                updateSelectedNodeData(winnerMetricPatch(next))
              }
            />
          </PanelField>
        </div>
      ) : null}
    </div>
  );
}
