"use client";

import { XMarkIcon } from "@heroicons/react/24/outline";

import { isJsonObject } from "@/lib/utils";

import { PROPERTY_HINT_CLASS, PROPERTY_INPUT_CLASS } from "../property-select";

/** The A/B split's variants and their relative weights. */
export function SplitStepFields({
  selectedNodeData,
  updateSelectedNodeData,
}: {
  selectedNodeData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
}) {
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
    </div>
  );
}
