"use client";

import { useState } from "react";

import type { VariantKeys } from "@/automation/types/split-step";
import {
  appendVariantKey,
  initialVariantKeys,
  reconcileVariantKeys,
  removeVariantKey,
} from "@/automation/utils/split-variants";

export interface VariantKeyList {
  /** One stable key per row, in row order. */
  ids: string[];
  removeAt: (index: number) => void;
  append: () => void;
}

/**
 * Variants have no id on the wire, so each row gets one here. A key follows
 * its row through removals, so React never reuses a row's DOM for another.
 */
export function useVariantKeys(count: number): VariantKeyList {
  const [state, setState] = useState<VariantKeys>(() =>
    initialVariantKeys(count)
  );
  const keys = reconcileVariantKeys(state, count);
  return {
    ids: keys.ids,
    removeAt: (index) => setState(removeVariantKey(keys, index)),
    append: () => setState(appendVariantKey(keys)),
  };
}
