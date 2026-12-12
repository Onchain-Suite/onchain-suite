import type {
  HoldoutPolicy,
  UpdateHoldoutPolicyBody,
} from "@/settings/holdout.service";

/** What the form edits. The two percentages stay text while being typed. */
export interface HoldoutDraft {
  campaignPct: string;
  globalPct: string;
  globalEnabled: boolean;
}

export const EMPTY_HOLDOUT_DRAFT: HoldoutDraft = {
  campaignPct: "",
  globalPct: "",
  globalEnabled: false,
};

/**
 * A finite number from 0 to 100. Blank text is not a number (it must never
 * read as a typed 0, which turns the holdout off), so it is invalid.
 */
export function isValidPct(raw: string): boolean {
  if (raw.trim().length === 0) return false;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

/** Whether to show the "enter a number" hint: any invalid text, blank too. */
export function showsPctError(raw: string): boolean {
  return !isValidPct(raw);
}

/** "Jan 5, 2026" for a usable ISO date, else null (never rotated). */
export function formatRotatedAt(iso: string): string | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t) || t <= 0) return null;
  return new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function draftFromPolicy(policy: HoldoutPolicy): HoldoutDraft {
  return {
    campaignPct: String(policy.campaignPct),
    globalPct: String(policy.globalPct),
    globalEnabled: policy.globalEnabled,
  };
}

/** Whether the draft differs from the saved policy. No policy, not dirty. */
export function isDraftDirty(
  policy: HoldoutPolicy | undefined,
  draft: HoldoutDraft
): boolean {
  if (!policy) return false;
  // The global pct is hidden while its control is off and never sent when it
  // is not a valid number, so neither case can make the form dirty (a blank
  // would read as 0 and keep Save enabled for a no-op).
  const globalCounts = draft.globalEnabled && isValidPct(draft.globalPct);
  return (
    Number(draft.campaignPct) !== policy.campaignPct ||
    (globalCounts && Number(draft.globalPct) !== policy.globalPct) ||
    draft.globalEnabled !== policy.globalEnabled
  );
}

/**
 * The save body. A percentage that is not a valid number is left out rather
 * than sent as 0 (only the global one can be, while its control is off).
 */
export function draftToUpdateBody(
  draft: HoldoutDraft
): UpdateHoldoutPolicyBody {
  return {
    campaignPct: Number(draft.campaignPct),
    globalPct: isValidPct(draft.globalPct)
      ? Number(draft.globalPct)
      : undefined,
    globalEnabled: draft.globalEnabled,
  };
}

/** The header badge: "Off" only when neither control group is active. */
export function holdoutBadgeLabel(policy: HoldoutPolicy): string {
  const off = policy.campaignPct === 0 && !policy.globalEnabled;
  return off ? "Off" : `${policy.campaignPct}% per campaign`;
}
