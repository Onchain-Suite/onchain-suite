import { isJsonObject } from "@/lib/utils";

import {
  type ApiError,
  AUTOMATION_BUILDER_INVALID,
} from "./builder-issues-api-error";
import { hintForIssue, humanizeIssueCode } from "./builder-issues-hints";
import type {
  BuilderIssue,
  BuilderIssueSeverity,
} from "./builder-issues-types";
import { asText, readNodeId } from "./server-issues-read";

export { parseWatchesSkipped, parseWatchState } from "./server-issues-watch";

/*
 * What the SERVER said about a graph, turned into issues: the validate/save
 * verdict (`errors[]` / `warnings[]`), a thrown AUTOMATION_BUILDER_INVALID,
 * and the watch state of a published trigger. The local pre-flight checks
 * live in builder-issues.ts; this module only reads responses.
 */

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
