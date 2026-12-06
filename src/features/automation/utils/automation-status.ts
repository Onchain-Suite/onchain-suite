import type { AutomationsStatus } from "../contracts";

const STATUSES: readonly AutomationsStatus[] = [
  "draft",
  "active",
  "paused",
  "archived",
];

/** True for exactly the four lifecycle values the backend defines. */
export const isAutomationStatus = (v: unknown): v is AutomationsStatus =>
  typeof v === "string" && (STATUSES as readonly string[]).includes(v);

/**
 * A wire status narrowed to the union, or `null` when the backend sent
 * something else (a new value, a wrong case, a non-string). Callers decide the
 * fallback; the list rows treat anything but active/paused as a draft.
 */
export const parseAutomationStatus = (v: unknown): AutomationsStatus | null =>
  isAutomationStatus(v) ? v : null;
