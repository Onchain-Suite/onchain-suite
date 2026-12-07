import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useVariantKeys } from "./use-variant-keys";

describe("useVariantKeys", () => {
  it("gives one unique key per row", () => {
    const { result } = renderHook(() => useVariantKeys(3));
    expect(new Set(result.current.ids).size).toBe(3);
  });

  it("keeps surviving rows' keys when one is removed", () => {
    const { result, rerender } = renderHook(({ n }) => useVariantKeys(n), {
      initialProps: { n: 3 },
    });
    const [a, , c] = result.current.ids;
    act(() => result.current.removeAt(1));
    rerender({ n: 2 });
    expect(result.current.ids).toEqual([a, c]);
  });

  it("mints a fresh key on append", () => {
    const { result, rerender } = renderHook(({ n }) => useVariantKeys(n), {
      initialProps: { n: 1 },
    });
    const [first] = result.current.ids;
    act(() => result.current.append());
    rerender({ n: 2 });
    expect(result.current.ids[0]).toBe(first);
    expect(result.current.ids[1]).not.toBe(first);
  });

  it("copes with the row count changing from outside", () => {
    const { result, rerender } = renderHook(({ n }) => useVariantKeys(n), {
      initialProps: { n: 0 },
    });
    expect(result.current.ids).toEqual([]);
    rerender({ n: 2 });
    expect(new Set(result.current.ids).size).toBe(2);
  });
});
