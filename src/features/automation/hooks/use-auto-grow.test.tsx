import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAutoGrow } from "./use-auto-grow";

function attach(scrollHeight: number) {
  const el = document.createElement("textarea");
  Object.defineProperty(el, "scrollHeight", { value: scrollHeight });
  return el;
}

describe("useAutoGrow", () => {
  it("does nothing while no element is attached", () => {
    const { result } = renderHook(() =>
      useAutoGrow({ value: "", minHeight: 76, maxHeight: 320 })
    );
    expect(() => result.current.resize()).not.toThrow();
  });

  it("sizes an attached element within bounds and scrolls past the cap", () => {
    const { result } = renderHook(() =>
      useAutoGrow({ value: "x", minHeight: 76, maxHeight: 320 })
    );
    const el = attach(900);
    result.current.ref.current = el;
    result.current.resize();
    expect(el.style.height).toBe("320px");
    expect(el.style.overflowY).toBe("auto");
  });

  it("keeps the minimum for short content", () => {
    const { result } = renderHook(() =>
      useAutoGrow({ value: "", minHeight: 76, maxHeight: 320 })
    );
    const el = attach(0);
    result.current.ref.current = el;
    result.current.resize();
    expect(el.style.height).toBe("76px");
    expect(el.style.overflowY).toBe("hidden");
  });
});
