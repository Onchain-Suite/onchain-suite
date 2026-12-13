import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSparkles } from "./use-sparkles";

describe("useSparkles", () => {
  it("rolls six sparkles once and keeps them across re-renders", () => {
    const { result, rerender } = renderHook(() => useSparkles());
    const first = result.current;
    expect(first).toHaveLength(6);
    expect(new Set(first.map((s) => s.id)).size).toBe(6);
    rerender();
    expect(result.current).toBe(first);
  });
});
