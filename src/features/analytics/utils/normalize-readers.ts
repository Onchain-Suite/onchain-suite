import { isJsonObject } from "@/lib/utils";

import { PERIOD_IDS } from "../constants/period";
import type { AnalyticsPeriod, KpiValue } from "../contracts";

/** Readers for untrusted response fields (used by `normalize.ts`). Pure. */

export type Obj = Record<string, unknown>;
export const obj = (v: unknown): Obj => (isJsonObject(v) ? v : {});
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** A finite number, else null. Numeric strings count. */
export const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) {
    return Number(v);
  }
  return null;
};
export const count = (v: unknown): number | null => num(v);

export const period = (
  v: unknown,
  fallback: AnalyticsPeriod
): AnalyticsPeriod =>
  (PERIOD_IDS as readonly unknown[]).includes(v)
    ? (v as AnalyticsPeriod)
    : fallback;

export const notes = (v: unknown): string[] =>
  arr(obj(v).notes).filter((n): n is string => typeof n === "string");

export const kpi = (v: unknown): KpiValue => {
  const o = obj(v);
  return {
    value: num(o.value),
    previous: num(o.previous),
    changePct: num(o.changePct),
  };
};
