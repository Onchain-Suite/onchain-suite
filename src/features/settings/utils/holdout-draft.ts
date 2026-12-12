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

/** A finite number from 0 to 100. Blank text reads as 0 (holdout off). */
export function isValidPct(raw: string): boolean {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

/** Whether to show the "enter a number" hint: invalid and not just empty. */
export function showsPctError(raw: string): boolean {
  return !isValidPct(raw) && raw.trim().length > 0;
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
  return (
    Number(draft.campaignPct) !== policy.campaignPct ||
    Number(draft.globalPct) !== policy.globalPct ||
    draft.globalEnabled !== policy.globalEnabled
  );
}

export function draftToUpdateBody(
  draft: HoldoutDraft
): UpdateHoldoutPolicyBody {
  return {
    campaignPct: Number(draft.campaignPct),
    globalPct: Number(draft.globalPct),
    globalEnabled: draft.globalEnabled,
  };
}

/** The header badge: "Off" only when neither control group is active. */
export function holdoutBadgeLabel(policy: HoldoutPolicy): string {
  const off = policy.campaignPct === 0 && !policy.globalEnabled;
  return off ? "Off" : `${policy.campaignPct}% per campaign`;
}
