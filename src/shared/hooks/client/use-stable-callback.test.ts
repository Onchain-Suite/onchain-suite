import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useStableCallback } from "./use-stable-callback";

describe("useStableCallback", () => {
  it("keeps one identity and calls the latest function", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useStableCallback(() => value),
      { initialProps: { value: 1 } }
    );
    const first = result.current;
    expect(first()).toBe(1);

    rerender({ value: 2 });

    expect(result.current).toBe(first);
    expect(result.current()).toBe(2);
  });
});
