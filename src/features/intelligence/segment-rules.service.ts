import { isJsonObject } from "@/lib/utils";

import type {
  SegmentExplainResponse,
  SegmentExplanation,
  SegmentReachable,
  SegmentRuleExplanation,
  SegmentRules,
} from "./contracts/segment-rules";
import {
  intelligenceRequest,
  intelligenceRequestEnvelope,
} from "./intelligence.service";

/**
 * Segment rules API for the Intelligence builder: preview a draft, explain a
 * saved segment, and turn a description into rules. Every call speaks the
 * canonical rule tree (contracts/segment-rules.ts).
 */

/** A wallet in the live preview. */
export interface IntelligenceSegmentPreviewWallet {
  address: string;
  ens?: string | null;
}

/** Live preview of a draft segment: the number a send would reach, and why. */
export interface IntelligenceSegmentPreview {
  matchCount: number | null;
  reachable: SegmentReachable | null;
  sampleWallets: IntelligenceSegmentPreviewWallet[];
  explanation: SegmentExplanation | null;
}

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

const toExplanationRule = (raw: unknown): SegmentRuleExplanation | null => {
  if (!isJsonObject(raw) || !isJsonObject(raw.rule)) return null;
  const matched = num(raw.matched);
  if (matched === null) return null;
  return {
    index: num(raw.index) ?? 0,
    path: typeof raw.path === "string" ? raw.path : "",
    rule: raw.rule as unknown as SegmentRuleExplanation["rule"],
    matched,
    unknown: num(raw.unknown),
  };
};

export const normalizeExplanation = (
  raw: unknown
): SegmentExplanation | null => {
  if (!isJsonObject(raw)) return null;
  const combine =
    raw.combine === "all" ||
    raw.combine === "any" ||
    raw.combine === "single" ||
    raw.combine === "none"
      ? raw.combine
      : "none";
  const rules = Array.isArray(raw.rules)
    ? raw.rules
        .map(toExplanationRule)
        .filter((r): r is SegmentRuleExplanation => r !== null)
    : [];
  return {
    combine,
    rules,
    rulesProblem:
      typeof raw.rulesProblem === "string" ? raw.rulesProblem : null,
  };
};

const normalizeReachable = (raw: unknown): SegmentReachable | null => {
  if (!isJsonObject(raw)) return null;
  const email = num(raw.email);
  const push = num(raw.push);
  return email === null || push === null ? null : { email, push };
};

export const normalizeSegmentPreview = (
  payload: unknown
): IntelligenceSegmentPreview => {
  const obj = isJsonObject(payload) ? payload : {};
  const sample = Array.isArray(obj.sampleWallets) ? obj.sampleWallets : [];
  return {
    matchCount: num(obj.count),
    reachable: normalizeReachable(obj.reachable),
    sampleWallets: sample
      .filter((w): w is string => typeof w === "string" && w.length > 0)
      .slice(0, 5)
      .map((address) => ({ address, ens: null })),
    explanation: normalizeExplanation(obj.explanation),
  };
};

export const segmentRulesService = {
  /**
   * One page of `GET /intelligence/segments`, with the envelope's `meta`
   * (`totalItems`, `hasNextPage`) kept so the list can page to the end.
   */
  listSegmentsPage(page: number, limit: number, orgId?: string) {
    return intelligenceRequestEnvelope(
      { method: "GET", url: "/intelligence/segments", params: { page, limit } },
      orgId
    );
  },

  /**
   * `POST /audience/segments/preview`: the same evaluator as the saved
   * segment, so the number before saving is the number a send reaches.
   * Never call it with no rules: no criteria counts the whole workspace.
   */
  async previewRules(
    rules: SegmentRules,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ): Promise<IntelligenceSegmentPreview> {
    const payload = await intelligenceRequest<unknown>(
      {
        method: "POST",
        url: "/audience/segments/preview",
        data: { criteria: { rules } },
        signal: options?.signal,
      },
      orgId
    );
    return normalizeSegmentPreview(payload);
  },

  /** `GET /audience/segments/:id/explain`: per-rule matched and unknown counts. */
  async explainSegment(
    segmentId: string,
    orgId?: string
  ): Promise<SegmentExplainResponse | null> {
    const payload = await intelligenceRequest<unknown>(
      {
        method: "GET",
        url: `/audience/segments/${encodeURIComponent(segmentId)}/explain`,
      },
      orgId
    );
    const explanation = normalizeExplanation(payload);
    const total = isJsonObject(payload) ? num(payload.total) : null;
    return explanation && total !== null ? { ...explanation, total } : null;
  },

  /**
   * Natural language to rules (`POST /intelligence/segments/generate-rules`,
   * EDITOR+). The backend returns the canonical tree in `rules` (null when
   * nothing mapped); the builder shows it for confirmation before saving.
   */
  async generateRules(
    prompt: string,
    orgId?: string
  ): Promise<{ rules: SegmentRules | null }> {
    const payload = await intelligenceRequest<unknown>(
      {
        method: "POST",
        url: "/intelligence/segments/generate-rules",
        data: { prompt },
      },
      orgId
    );
    const root = isJsonObject(payload) ? payload : {};
    return {
      rules: isJsonObject(root.rules)
        ? (root.rules as unknown as SegmentRules)
        : null,
    };
  },
};
