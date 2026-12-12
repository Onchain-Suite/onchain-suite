import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { Field } from "../panel-ui";
import { PlusIcon } from "./split-icons";
import { VariantRow } from "./variant-row";
import { useVariantKeys } from "@/automation/hooks/use-variant-keys";
import type { SplitVariant } from "@/automation/types/split-step";
import {
  patchVariant,
  totalWeight,
  withNewVariant,
  withoutVariant,
} from "@/automation/utils/split-variants";

export interface VariantRowsProps {
  variants: SplitVariant[];
  onChange: (variants: SplitVariant[]) => void;
}

/** The variants and their shares, with add and remove. */
export function VariantRows({ variants, onChange }: VariantRowsProps) {
  const total = totalWeight(variants);
  const keys = useVariantKeys(variants.length);
  const onPatch = useStableCallback(
    (index: number, patch: Partial<SplitVariant>) =>
      onChange(patchVariant(variants, index, patch))
  );
  const onRemove = useStableCallback((index: number) => {
    keys.removeAt(index);
    onChange(withoutVariant(variants, index));
  });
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
          <VariantRow
            key={keys.ids[i]}
            index={i}
            variant={v}
            onPatch={onPatch}
            onRemove={onRemove}
          />
        ))}
      </ol>
      <button
        type="button"
        className="abp-link inline-flex items-center gap-1"
        onClick={() => {
          keys.append();
          onChange(withNewVariant(variants));
        }}
      >
        <PlusIcon aria-hidden="true" className="h-3.5 w-3.5" />
        Add a variant
      </button>
    </Field>
  );
}
