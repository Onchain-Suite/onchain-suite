import { isJsonObject } from "@/lib/utils";

import type { FrequencyCapSettings } from "@/settings/contracts";

/*
 * The workspace message limit (`/organization/settings/frequency-cap`):
 * reading the wire shape and checking what the user typed, kept pure so the
 * bounds are tested without rendering the card.
 */

export const MAX_PER_CONTACT = { min: 1, max: 100, fallback: 3 } as const;
export const WINDOW_DAYS = { min: 1, max: 90, fallback: 7 } as const;

interface InRangeParams {
  min: number;
  max: number;
  fallback: number;
}

const inRange = (v: unknown, bounds: InRangeParams): number =>
  typeof v === "number" &&
  Number.isInteger(v) &&
  v >= bounds.min &&
  v <= bounds.max
    ? v
    : bounds.fallback;

/** The settings from a response body (envelope already unwrapped). */
export const readFrequencyCap = (raw: unknown): FrequencyCapSettings => {
  const r = isJsonObject(raw) ? raw : {};
  return {
    enabled: r.enabled === true,
    maxPerContact: inRange(r.maxPerContact, MAX_PER_CONTACT),
    windowDays: inRange(r.windowDays, WINDOW_DAYS),
  };
};

export interface ParseLimitInputParams {
  min: number;
  max: number;
}

/**
 * A whole number typed into one of the limit's boxes, or null when it is
 * empty, fractional or out of the backend's range (the save stays disabled).
 */
export const parseLimitInput = (
  text: string,
  bounds: ParseLimitInputParams
): number | null => {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= bounds.min && n <= bounds.max ? n : null;
};

/** The header chip: "3 every 7 days", or "Off". */
export const describeFrequencyCap = (s: FrequencyCapSettings): string =>
  s.enabled
    ? `${s.maxPerContact} every ${s.windowDays === 1 ? "day" : `${s.windowDays} days`}`
    : "Off";
