import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type { AudienceSegment } from "./audience.service";
import type {
  CreateRuleSegmentRequest,
  PutSegmentRulesRequest,
  PutSegmentRulesResult,
  SegmentPreviewRequest,
  SegmentPreviewResult,
  SegmentReachableCounts,
  SegmentRules,
  SegmentRulesCriteria,
} from "./contracts/segment-rules";
import {
  readSegmentRulesError,
  type SegmentRulesErrorInfo,
} from "./utils/segment-rules";

export type {
  PutSegmentRulesResult,
  SegmentPreviewResult,
  SegmentRules,
} from "./contracts/segment-rules";

const headers = () => {
  const orgId = getSelectedOrganizationId();
  return {
    ...(orgId ? { "x-org-id": orgId } : {}),
    // Callers own the messaging (per-row issues, a hidden preview on 404),
    // so the global error toast stays out of it.
    "x-onchain-silent-error": "1",
  };
};

const unwrap = (p: unknown): unknown =>
  isJsonObject(p) && "data" in p ? p.data : p;

/** An Error carrying the status, the code and the per-row `errors`. */
export class SegmentRulesError extends Error {
  readonly info: SegmentRulesErrorInfo;
  constructor(e: unknown) {
    const info = readSegmentRulesError(e);
    super(info.message ?? "Segment request failed", { cause: e });
    this.name = "SegmentRulesError";
    this.info = info;
  }
}

const num = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;

const readReachable = (v: unknown): SegmentReachableCounts => {
  const r = isJsonObject(v) ? v : {};
  return { email: num(r.email), push: num(r.push) };
};

const readPreview = (body: unknown): SegmentPreviewResult => {
  const b = isJsonObject(body) ? body : {};
  return { count: num(b.count), reachable: readReachable(b.reachable) };
};

const call = async <T>(
  run: () => Promise<{ data: unknown }>,
  read: (body: unknown) => T
): Promise<T> => {
  try {
    const res = await run();
    return read(unwrap(res.data));
  } catch (e) {
    // An aborted preview is not a failure anyone should see.
    if (e instanceof Error && e.name === "CanceledError") throw e;
    throw new SegmentRulesError(e);
  }
};

export const segmentRulesService = {
  /**
   * `POST /audience/segments/preview`: how many contacts a draft matches,
   * from the same evaluator the saved list uses. Pass the query's `signal`
   * so a stale preview is cancelled when the rules change again.
   */
  preview(
    criteria: SegmentRulesCriteria,
    signal?: AbortSignal
  ): Promise<SegmentPreviewResult> {
    const body: SegmentPreviewRequest = { criteria };
    return call(
      () =>
        apiClient.post("/audience/segments/preview", body, {
          headers: headers(),
          signal,
        }),
      readPreview
    );
  },

  /** `POST /audience/segments` with `criteria.rules`. */
  createRuleSegment(name: string, rules: SegmentRules) {
    const body: CreateRuleSegmentRequest = { name, criteria: { rules } };
    return call(
      () => apiClient.post("/audience/segments", body, { headers: headers() }),
      (b) => b as AudienceSegment
    );
  },

  /**
   * `PUT /audience/segments/:id/rules`. `null` removes the rules: the list
   * becomes an empty hand-managed list, never a list of everyone.
   */
  putRules(id: string, rules: SegmentRules | null) {
    const body: PutSegmentRulesRequest = { rules };
    return call(
      () =>
        apiClient.put(
          `/audience/segments/${encodeURIComponent(id)}/rules`,
          body,
          { headers: headers() }
        ),
      (b): PutSegmentRulesResult => {
        const o = isJsonObject(b) ? b : {};
        return {
          ...readPreview(o),
          id: typeof o.id === "string" ? o.id : id,
          criteria: (isJsonObject(o.criteria)
            ? o.criteria
            : {}) as SegmentRulesCriteria,
        };
      }
    );
  },
};
