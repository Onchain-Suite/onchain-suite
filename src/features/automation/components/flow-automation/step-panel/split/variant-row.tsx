import { memo } from "react";

import { XMarkIcon } from "./split-icons";
import type { SplitVariant } from "@/automation/types/split-step";
import { clampWeight, variantTag } from "@/automation/utils/split-variants";

export interface VariantRowProps {
  index: number;
  variant: SplitVariant;
  onPatch: (index: number, patch: Partial<SplitVariant>) => void;
  onRemove: (index: number) => void;
}

/** One variant: its tag, label, share and a remove button. */
export const VariantRow = memo(function VariantRow({
  index,
  variant,
  onPatch,
  onRemove,
}: VariantRowProps) {
  return (
    <li>
      <span className="abp-rowtag">{variantTag(index)}</span>
      <div className="abp-rowbody">
        <div className="abp-pair">
          <input
            className="abp-input"
            aria-label={`Label for variant ${index + 1}`}
            placeholder="Label"
            value={variant.label}
            onChange={(e) => onPatch(index, { label: e.target.value })}
          />
          <input
            type="number"
            min={0}
            className="abp-input"
            aria-label={`Weight for variant ${index + 1}`}
            value={variant.weight}
            onChange={(e) =>
              onPatch(index, { weight: clampWeight(e.target.value) })
            }
          />
        </div>
      </div>
      <button
        type="button"
        className="abp-x"
        aria-label={`Remove variant ${variant.label || index + 1}`}
        onClick={() => onRemove(index)}
      >
        <XMarkIcon aria-hidden="true" />
      </button>
    </li>
  );
});
