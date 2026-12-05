"use client";

import { Cancel01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { isJsonObject } from "@/lib/utils";

import { PropertySelect } from "../property-select";
import { Field } from "./panel-ui";
import {
  winnerMetricChoice,
  winnerMetricOptions,
  winnerMetricPatch,
} from "@/automation/utils/split-report";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

export interface SplitVariant {
  label: string;
  weight: number;
}

/** A split step's variants as the panel edits them. */
const splitVariants = (raw: unknown): SplitVariant[] =>
  Array.isArray(raw)
    ? raw.map((v) => {
        const r = isJsonObject(v) ? v : {};
        return { label: String(r.label ?? ""), weight: Number(r.weight) || 0 };
      })
    : [];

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
  const variants = splitVariants(data.variants);
  return (
    <>
      <VariantRows
        variants={variants}
        onChange={(next) => onChange({ variants: next })}
      />
      <Field
        label="Pick the winner by"
        hint={
          data.winnerMetric === "opens"
            ? "Opens can't pick a winner: Apple Mail opens every email it delivers. Choose clicks or goal conversions."
            : "Used by the report to recommend a version. Opens are never used: Apple Mail opens every email it delivers."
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

interface VariantRowsProps {
  variants: SplitVariant[];
  onChange: (variants: SplitVariant[]) => void;
}

function VariantRows({ variants, onChange }: VariantRowsProps) {
  const total = variants.reduce((s, v) => s + v.weight, 0);
  const put = (i: number, patch: Partial<SplitVariant>) =>
    onChange(variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  return (
    <Field
      label="Send people"
      hint={
        <>
          Each person gets one variant at random, in these shares
          {total > 0 ? ` (total ${total})` : ""}. Label one{" "}
          <span className="abp-mono">holdout</span> and leave its path empty for
          a control group.
        </>
      }
    >
      <ol className="abp-rows">
        {variants.map((v, i) => (
          // Variants have no id and every input is controlled, so the index is a safe key.
          // eslint-disable-next-line react/no-array-index-key
          <li key={i}>
            <span className="abp-rowtag">
              {String.fromCharCode(65 + (i % 26))}
            </span>
            <div className="abp-rowbody">
              <div className="abp-pair">
                <input
                  className="abp-input"
                  aria-label={`Label for variant ${i + 1}`}
                  placeholder="Label"
                  value={v.label}
                  onChange={(e) => put(i, { label: e.target.value })}
                />
                <input
                  type="number"
                  min={0}
                  className="abp-input"
                  aria-label={`Weight for variant ${i + 1}`}
                  value={v.weight}
                  onChange={(e) =>
                    put(i, { weight: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </div>
            </div>
            <button
              type="button"
              className="abp-x"
              aria-label={`Remove variant ${v.label || i + 1}`}
              onClick={() => onChange(variants.filter((_, j) => j !== i))}
            >
              <XMarkIcon aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="abp-link inline-flex items-center gap-1"
        onClick={() => onChange([...variants, { label: "", weight: 50 }])}
      >
        <PlusIcon aria-hidden="true" className="h-3.5 w-3.5" />
        Add a variant
      </button>
    </Field>
  );
}
