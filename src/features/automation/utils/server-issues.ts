import { isJsonObject } from "@/lib/utils";

import {
  type ApiError,
  AUTOMATION_BUILDER_INVALID,
  type BuilderIssue,
  type BuilderIssueSeverity,
  hintForIssue,
  humanizeIssueCode,
} from "./builder-issues";

/*
 * What the SERVER said about a graph, turned into issues: the validate/save
 * verdict (`errors[]` / `warnings[]`), a thrown AUTOMATION_BUILDER_INVALID,
 * and the watch state of a published trigger. The local pre-flight checks
 * live in builder-issues.ts; this module only reads responses.
 */

const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const readNodeId = (entry: Record<string, unknown>): string =>
  asText(entry.nodeId) ||
  asText(entry.node_id) ||
  asText(entry.stepId) ||
  asText(entry.step_id) ||
  asText(entry.node) ||
  asText(entry.id);

/** One raw `errors[]` / `warnings[]` entry (object or bare string) → an issue. */
const toIssue = (
  entry: unknown,
  severity: BuilderIssueSeverity,
  index: number
): BuilderIssue | null => {
  if (typeof entry === "string") {
    const message = entry.trim();
    if (message.length === 0) return null;
    return {
      id: `server-${severity}-${index}`,
      severity,
      code: "",
      message,
      hint: hintForIssue(message),
      source: "server",
    };
  }
  if (!isJsonObject(entry)) return null;

  const code = asText(entry.code);
  const message = asText(entry.message) || asText(entry.reason);
  const nodeId = readNodeId(entry);
  const path = asText(entry.path);
  const resolved = message || humanizeIssueCode(code);
  if (resolved.length === 0 && nodeId.length === 0) return null;

  return {
    id: `server-${severity}-${nodeId || code || index}-${index}`,
    severity,
    code,
    ...(nodeId ? { nodeId } : {}),
    ...(path ? { path } : {}),
    message: resolved || "This step needs setup",
    // Code first: a message like "The No path is empty" would otherwise match
    // the empty-flow rule instead of its own branch rule.
    hint: hintForIssue(code) || hintForIssue(message),
    source: "server",
  };
};

/** Containers an `errors[]` array could be hiding in, innermost first. */
const issueContainers = (source: unknown): unknown[] => {
  const out: unknown[] = [];
  const visit = (value: unknown, depth: number) => {
    if (depth > 3 || !isJsonObject(value)) return;
    out.push(value);
    visit(value.details, depth + 1);
    visit(value.error, depth + 1);
    visit(value.data, depth + 1);
  };
  visit(source, 0);
  return out;
};

const readIssueArray = (
  source: unknown,
  key: "errors" | "warnings"
): unknown[] => {
  for (const container of issueContainers(source)) {
    const value = (container as Record<string, unknown>)[key];
    if (Array.isArray(value)) return value;
  }
  return [];
};

/**
 * Normalize a `POST /builder/validate` response (or anything else carrying
 * `errors` / `warnings`) into a flat issue list.
 */
export const parseValidationIssues = (payload: unknown): BuilderIssue[] => [
  ...readIssueArray(payload, "errors")
    .map((entry, i) => toIssue(entry, "error", i))
    .filter((issue): issue is BuilderIssue => issue !== null),
  ...readIssueArray(payload, "warnings")
    .map((entry, i) => toIssue(entry, "warning", i))
    .filter((issue): issue is BuilderIssue => issue !== null),
];

/**
 * Pull the per-step issues out of a thrown `AUTOMATION_BUILDER_INVALID` (or any
 * API error that carried `errors` / `warnings`). Returns [] when the error has
 * no structured payload, so callers fall back to their generic handling.
 */
export const parseBuilderErrorIssues = (error: unknown): BuilderIssue[] => {
  if (!(error instanceof Error)) return [];
  const { details, body } = error as ApiError;
  const fromDetails = parseValidationIssues(details);
  if (fromDetails.length > 0) return fromDetails;
  return parseValidationIssues(body);
};

/** True when the failure is the builder's own graph rejection. */
export const isBuilderInvalidError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  const { code } = error as ApiError;
  if (code === AUTOMATION_BUILDER_INVALID) return true;
  return /builder graph is invalid/i.test(error.message);
};

/**
 * `watchesSkipped` from a publish response → warning issues. The graph was
 * valid and the automation now reads ACTIVE, but these triggers are subscribed
 * to nothing and will never fire - the exact silent failure the builder has to
 * surface rather than showing a green "published".
 */
export const parseWatchesSkipped = (payload: unknown): BuilderIssue[] => {
  const list =
    isJsonObject(payload) && Array.isArray(payload.watchesSkipped)
      ? payload.watchesSkipped
      : [];
  return list
    .map((entry, index): BuilderIssue | null => {
      if (!isJsonObject(entry)) return null;
      const code = asText(entry.code) || "WATCH_SKIPPED";
      const nodeId = readNodeId(entry);
      const reason =
        asText(entry.reason) ||
        WATCH_STATE_REASONS[code] ||
        humanizeIssueCode(code).toLowerCase();
      return {
        id: `watch-${nodeId || code}-${index}`,
        severity: "warning",
        code,
        ...(nodeId ? { nodeId } : {}),
        message: `This trigger is not live - ${reason}`,
        hint: hintForIssue(code),
        source: "server",
      };
    })
    .filter((issue): issue is BuilderIssue => issue !== null);
};

/**
 * `GET /automations/{id}/watches` → issues. This answers "is my trigger
 * actually receiving events?", which `watchesSkipped` cannot: a watch can bind
 * cleanly at publish and be marked `failed` by the reconciler days later.
 *
 * `subscriptions: "unavailable"` means the READ failed, not that nothing is
 * subscribed - it deliberately produces no issues, because telling someone
 * their working automation is dead is worse than saying nothing.
 */
export const parseWatchState = (payload: unknown): BuilderIssue[] => {
  if (!isJsonObject(payload)) return [];
  const subscriptionsKnown = asText(payload.subscriptions) !== "unavailable";
  const triggers = Array.isArray(payload.triggers) ? payload.triggers : [];

  return triggers
    .map((entry, index): BuilderIssue | null => {
      if (!isJsonObject(entry)) return null;
      if (entry.live === true) {
        // Live, but the reconciler recorded an error on the last attempt.
        const lastError = asText(entry.lastError);
        if (lastError.length === 0) return null;
        const nodeId = readNodeId(entry);
        return {
          id: `watch-error-${nodeId || index}`,
          severity: "warning",
          code: "WATCH_FAILED",
          ...(nodeId ? { nodeId } : {}),
          message: `This trigger reported an error - ${lastError}`,
          hint: hintForIssue("WATCH_FAILED"),
          source: "server",
        };
      }

      const code =
        asText(entry.code) || watchStatusCode(asText(entry.watchStatus));
      // A missing binding proves nothing while the subscription read is down.
      if (!subscriptionsKnown && code === "WATCH_NOT_REGISTERED") return null;
      const nodeId = readNodeId(entry);
      const reason =
        asText(entry.reason) ||
        WATCH_STATE_REASONS[code] ||
        humanizeIssueCode(code).toLowerCase();
      return {
        id: `watch-${nodeId || code}-${index}`,
        severity: "warning",
        code,
        ...(nodeId ? { nodeId } : {}),
        message: `This trigger is not live - ${reason}`,
        hint: hintForIssue(code),
        source: "server",
      };
    })
    .filter((issue): issue is BuilderIssue => issue !== null);
};

/** Prose for a state the backend reports without a `reason` of its own. */
const WATCH_STATE_REASONS: Record<string, string> = {
  WATCH_FAILED: "the subscription could not be established",
  WATCH_DRAINING: "its subscription is being released",
  WATCH_NOT_REGISTERED: "it was never registered",
};

/** `draining` and `failed` are both "not receiving events", for different
 *  reasons - neither is `active`, and the copy differs. */
const watchStatusCode = (watchStatus: string): string => {
  if (watchStatus === "failed") return "WATCH_FAILED";
  if (watchStatus === "draining") return "WATCH_DRAINING";
  return "WATCH_NOT_REGISTERED";
};
