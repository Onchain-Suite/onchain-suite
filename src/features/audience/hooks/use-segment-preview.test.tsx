import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SegmentRules } from "../contracts/segment-rules";
import { PREVIEW_DEBOUNCE_MS, useSegmentPreview } from "./use-segment-preview";

const { preview, SegmentRulesError } = vi.hoisted(() => {
  class SegmentRulesError extends Error {
    info: {
      status: number | null;
      code: string | null;
      message: string | null;
      errors: { code: string; path: string; message: string }[];
    };
    constructor(info: SegmentRulesError["info"]) {
      super("x");
      this.info = info;
    }
  }
  return { preview: vi.fn(), SegmentRulesError };
});
vi.mock("../segment-rules.service", () => ({
  segmentRulesService: { preview },
  SegmentRulesError,
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

const gt = (value: number): SegmentRules => ({
  kind: "field",
  key: "points",
  op: "gt",
  value,
});

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  preview.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("useSegmentPreview", () => {
  it("counts the rules it opens with, then only the ones the user stopped on", async () => {
    preview.mockResolvedValue({ count: 7, reachable: { email: 5, push: 2 } });
    const { result, rerender } = renderHook(
      ({ rules }: { rules: SegmentRules | null }) => useSegmentPreview(rules),
      { wrapper, initialProps: { rules: gt(1) } }
    );
    rerender({ rules: gt(50) });
    rerender({ rules: gt(500) });
    expect(result.current.pending).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS + 10);
    });
    await waitFor(() => expect(result.current.result?.count).toBe(7));
    // Saved rules are counted at once; the in-between 50 never is.
    expect(preview.mock.calls.map((c) => c[0])).toEqual([
      { rules: gt(1) },
      { rules: gt(500) },
    ]);
    // The query's signal is passed so a stale request can be aborted.
    expect(preview.mock.calls[1][1]).toBeInstanceOf(AbortSignal);
  });

  it("does not ask while a rule is unfinished", async () => {
    renderHook(() => useSegmentPreview({ kind: "field", key: "", op: "eq" }), {
      wrapper,
    });
    await act(async () => {
      vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS * 2);
    });
    expect(preview).not.toHaveBeenCalled();
  });

  it("turns SEGMENT_RULES_INVALID into row issues", async () => {
    preview.mockRejectedValue(
      new SegmentRulesError({
        status: 400,
        code: "SEGMENT_RULES_INVALID",
        message: null,
        errors: [
          {
            code: "FIELD_VALUE_INVALID",
            path: "value",
            message: "needs a number",
          },
        ],
      })
    );
    const { result } = renderHook(() => useSegmentPreview(gt(5)), { wrapper });
    await act(async () => {
      vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS + 10);
    });
    await waitFor(() => expect(result.current.issues).toHaveLength(1));
    expect(result.current.issues[0]).toMatchObject({
      path: "value",
      severity: "error",
    });
    expect(result.current.failed).toBe(false);
  });

  it("reads a 404 as an older backend, not a failure", async () => {
    preview.mockRejectedValue(
      new SegmentRulesError({
        status: 404,
        code: null,
        message: null,
        errors: [],
      })
    );
    const { result } = renderHook(() => useSegmentPreview(gt(5)), { wrapper });
    await act(async () => {
      vi.advanceTimersByTime(PREVIEW_DEBOUNCE_MS + 10);
    });
    await waitFor(() => expect(result.current.unsupported).toBe(true));
    expect(result.current.failed).toBe(false);
  });
});
