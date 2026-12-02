import type { SegmentPreviewResult } from "../contracts/segment-rules";

const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** "1,840 contacts match" */
export const previewHeadline = (result: SegmentPreviewResult): string =>
  `${plural(result.count, "contact matches", "contacts match")}`;

/** "1,702 reachable by email, 655 by push" */
export const previewReach = (result: SegmentPreviewResult): string =>
  `${result.reachable.email.toLocaleString()} reachable by email, ${result.reachable.push.toLocaleString()} by push`;

/** The state of a live count, in the order the summary checks it. */
export type PreviewState =
  | "hidden"
  | "empty"
  | "incomplete"
  | "invalid"
  | "failed"
  | "counting"
  | "ready";

export interface PreviewStateInput {
  hasRules: boolean;
  complete: boolean;
  unsupported: boolean;
  failed: boolean;
  pending: boolean;
  issueCount: number;
  hasResult: boolean;
}

/** Which line the summary shows. A 404 hides it: an older backend. */
export const previewState = (p: PreviewStateInput): PreviewState => {
  if (p.unsupported) return "hidden";
  if (!p.hasRules) return "empty";
  if (!p.complete) return "incomplete";
  if (p.issueCount > 0) return "invalid";
  if (p.failed) return "failed";
  if (p.hasResult) return "ready";
  return "counting";
};

export const PREVIEW_MESSAGES: Record<
  Exclude<PreviewState, "hidden" | "ready">,
  string
> = {
  empty: "Add a rule to see who matches.",
  incomplete: "Finish each rule to see how many contacts match.",
  invalid: "Fix the highlighted rules to see a count.",
  failed: "We couldn't count matching contacts just now.",
  counting: "Counting matching contacts…",
};
