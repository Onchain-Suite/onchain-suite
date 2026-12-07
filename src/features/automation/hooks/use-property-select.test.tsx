import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { usePropertySelect } from "./use-property-select";

const OPTIONS = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
];

const key = (k: string) =>
  ({ key: k, preventDefault: vi.fn() }) as unknown as KeyboardEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
  };

function setup(over: Partial<Parameters<typeof usePropertySelect>[0]> = {}) {
  const onChange = vi.fn();
  const hook = renderHook(() =>
    usePropertySelect({
      value: "b",
      options: OPTIONS,
      onChange,
      disabled: false,
      ...over,
    })
  );
  return { ...hook, onChange };
}

describe("usePropertySelect", () => {
  it("starts closed with no highlight and the selected option resolved", () => {
    const { result } = setup();
    expect(result.current.open).toBe(false);
    expect(result.current.activeIndex).toBe(-1);
    expect(result.current.selected?.label).toBe("B");
  });

  it("has no selection for an unknown value", () => {
    expect(setup({ value: "zzz" }).result.current.selected).toBeNull();
  });

  it("opens on the selected option, or the first when none is selected", () => {
    const a = setup();
    act(() => a.result.current.toggle());
    expect(a.result.current.activeIndex).toBe(1);
    const b = setup({ value: "zzz" });
    act(() => b.result.current.toggle());
    expect(b.result.current.activeIndex).toBe(0);
  });

  it("does not open or react to keys while disabled", () => {
    const { result } = setup({ disabled: true });
    act(() => result.current.toggle());
    const e = key("Enter");
    act(() => result.current.onKeyDown(e));
    expect(result.current.open).toBe(false);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it("opens from a closed select with Enter, Space and ArrowDown only", () => {
    for (const k of ["Enter", " ", "ArrowDown"]) {
      const { result } = setup();
      act(() => result.current.onKeyDown(key(k)));
      expect(result.current.open).toBe(true);
    }
    const { result } = setup();
    const e = key("a");
    act(() => result.current.onKeyDown(e));
    expect(result.current.open).toBe(false);
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it("navigates, clamped, and commits the highlighted option", () => {
    const { result, onChange } = setup();
    act(() => result.current.toggle());
    act(() => result.current.onKeyDown(key("ArrowDown")));
    act(() => result.current.onKeyDown(key("ArrowDown")));
    expect(result.current.activeIndex).toBe(2);
    act(() => result.current.onKeyDown(key("Home")));
    expect(result.current.activeIndex).toBe(0);
    act(() => result.current.onKeyDown(key("Enter")));
    expect(onChange).toHaveBeenCalledWith("a");
    expect(result.current.open).toBe(false);
    expect(result.current.activeIndex).toBe(-1);
  });

  it("Escape closes without committing", () => {
    const { result, onChange } = setup();
    act(() => result.current.toggle());
    act(() => result.current.onKeyDown(key("Escape")));
    expect(result.current.open).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("commit ignores an out-of-range index", () => {
    const { result, onChange } = setup({ options: [] });
    act(() => result.current.toggle());
    act(() => result.current.commit(0));
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.open).toBe(true);
  });

  it("hover moves the highlight", () => {
    const { result } = setup();
    act(() => result.current.toggle());
    act(() => result.current.setActive(2));
    expect(result.current.activeIndex).toBe(2);
  });
});
