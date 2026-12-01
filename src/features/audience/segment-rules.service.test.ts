import { beforeEach, describe, expect, it, vi } from "vitest";

import type * as LibUtils from "@/lib/utils";

import {
  SegmentRulesError,
  segmentRulesService,
} from "./segment-rules.service";

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({ apiClient: api }));
vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<typeof LibUtils>()),
  getSelectedOrganizationId: () => "org_1",
}));

const rules = {
  all: [
    { kind: "field" as const, key: "points", op: "gt" as const, value: 500 },
    { kind: "field" as const, key: "in_discord", op: "is_false" as const },
  ],
};

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset();
});

describe("segmentRulesService.preview", () => {
  it("posts the criteria with the org and the abort signal, and unwraps", async () => {
    api.post.mockResolvedValue({
      data: {
        success: true,
        data: { count: 1840, reachable: { email: 1702, push: 655 } },
      },
    });
    const { signal } = new AbortController();
    const res = await segmentRulesService.preview({ rules }, signal);
    expect(res).toEqual({ count: 1840, reachable: { email: 1702, push: 655 } });
    const [[url, body, config]] = api.post.mock.calls;
    expect(url).toBe("/audience/segments/preview");
    expect(body).toEqual({ criteria: { rules } });
    expect(config.signal).toBe(signal);
    expect(config.headers["x-org-id"]).toBe("org_1");
    expect(config.headers["x-onchain-silent-error"]).toBe("1");
  });

  it("reads a bare body and fills missing numbers with 0", async () => {
    api.post.mockResolvedValue({ data: { count: 3 } });
    expect(await segmentRulesService.preview({ rules })).toEqual({
      count: 3,
      reachable: { email: 0, push: 0 },
    });
  });

  it("throws SegmentRulesError with the per-row errors", async () => {
    api.post.mockRejectedValue({
      response: {
        status: 400,
        data: {
          code: "SEGMENT_RULES_INVALID",
          errors: [
            {
              code: "FIELD_VALUE_INVALID",
              path: "all[0].value",
              message: "needs a number",
            },
          ],
        },
      },
    });
    const err = await segmentRulesService.preview({ rules }).catch((e) => e);
    expect(err).toBeInstanceOf(SegmentRulesError);
    expect(err.info.code).toBe("SEGMENT_RULES_INVALID");
    expect(err.info.errors[0].path).toBe("all[0].value");
  });

  it("rethrows a cancelled request as is", async () => {
    const cancelled = Object.assign(new Error("canceled"), {
      name: "CanceledError",
    });
    api.post.mockRejectedValue(cancelled);
    await expect(segmentRulesService.preview({ rules })).rejects.toBe(
      cancelled
    );
  });
});

describe("segmentRulesService.createRuleSegment", () => {
  it("posts name + criteria.rules to /audience/segments", async () => {
    api.post.mockResolvedValue({ data: { id: "s1", name: "500+" } });
    await segmentRulesService.createRuleSegment("500+", rules);
    expect(api.post.mock.calls[0][0]).toBe("/audience/segments");
    expect(api.post.mock.calls[0][1]).toEqual({
      name: "500+",
      criteria: { rules },
    });
  });
});

describe("segmentRulesService.putRules", () => {
  it("PUTs the rules and reads the new count", async () => {
    api.put.mockResolvedValue({
      data: {
        id: "s1",
        criteria: { rules },
        count: 12,
        reachable: { email: 10, push: 2 },
      },
    });
    const res = await segmentRulesService.putRules("s 1", rules);
    expect(api.put.mock.calls[0][0]).toBe("/audience/segments/s%201/rules");
    expect(api.put.mock.calls[0][1]).toEqual({ rules });
    expect(res).toEqual({
      id: "s1",
      criteria: { rules },
      count: 12,
      reachable: { email: 10, push: 2 },
    });
  });

  it("sends null to make the list hand-managed", async () => {
    api.put.mockResolvedValue({
      data: { id: "s1", criteria: { tagIds: ["t"] }, count: 0, reachable: {} },
    });
    const res = await segmentRulesService.putRules("s1", null);
    expect(api.put.mock.calls[0][1]).toEqual({ rules: null });
    expect(res.criteria).toEqual({ tagIds: ["t"] });
  });
});
