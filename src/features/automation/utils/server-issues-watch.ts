import { isJsonObject } from "@/lib/utils";

import { hintForIssue, humanizeIssueCode } from "./builder-issues-hints";
import type { BuilderIssue } from "./builder-issues-types";
import { asText, readNodeId } from "./server-issues-read";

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
