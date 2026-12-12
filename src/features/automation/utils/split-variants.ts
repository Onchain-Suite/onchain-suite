import { isJsonObject } from "@/lib/utils";

import { DEFAULT_VARIANT_WEIGHT } from "@/automation/constants/split-step";
import type { SplitVariant, VariantKeys } from "@/automation/types/split-step";

/** A split step's variants as the panel edits them; anything malformed reads as none or blank. */
export const splitVariants = (raw: unknown): SplitVariant[] =>
  Array.isArray(raw)
    ? raw.map((v) => {
        const r = isJsonObject(v) ? v : {};
        return { label: String(r.label ?? ""), weight: Number(r.weight) || 0 };
      })
    : [];

/** The sum of every share (weights are relative). */
export const totalWeight = (variants: readonly SplitVariant[]): number =>
  variants.reduce((s, v) => s + v.weight, 0);

/** A weight typed into the box: never negative, never NaN. */
export const clampWeight = (raw: string): number =>
  Math.max(0, Number(raw) || 0);

/** The A, B, C... tag for a row, wrapping after Z. */
export const variantTag = (index: number): string =>
  String.fromCharCode(65 + (index % 26));

/** The variants with row `index` patched. */
export const patchVariant = (
  variants: SplitVariant[],
  index: number,
  patch: Partial<SplitVariant>
): SplitVariant[] =>
  variants.map((v, j) => (j === index ? { ...v, ...patch } : v));

/** The variants without row `index`. */
export const withoutVariant = (
  variants: SplitVariant[],
  index: number
): SplitVariant[] => variants.filter((_, j) => j !== index);

/** The variants with a blank one appended. */
export const withNewVariant = (variants: SplitVariant[]): SplitVariant[] => [
  ...variants,
  { label: "", weight: DEFAULT_VARIANT_WEIGHT },
];

const mint = (n: number): string => `variant-${n}`;

/** Fresh keys for `count` rows. */
export const initialVariantKeys = (count: number): VariantKeys => ({
  ids: Array.from({ length: count }, (_, i) => mint(i)),
  next: count,
});

/**
 * Keys that match `count` rows: extra keys are dropped from the end, missing
 * ones minted. Pure, so a render can call it without writing state.
 */
export function reconcileVariantKeys(
  keys: VariantKeys,
  count: number
): VariantKeys {
  if (keys.ids.length === count) return keys;
  if (keys.ids.length > count) {
    return { ids: keys.ids.slice(0, count), next: keys.next };
  }
  const added = Array.from({ length: count - keys.ids.length }, (_, i) =>
    mint(keys.next + i)
  );
  return { ids: [...keys.ids, ...added], next: keys.next + added.length };
}

/** The keys after removing row `index`; the others keep theirs. */
export const removeVariantKey = (
  keys: VariantKeys,
  index: number
): VariantKeys => ({
  ids: keys.ids.filter((_, j) => j !== index),
  next: keys.next,
});

/** The keys after appending one row. */
export const appendVariantKey = (keys: VariantKeys): VariantKeys => ({
  ids: [...keys.ids, mint(keys.next)],
  next: keys.next + 1,
});
