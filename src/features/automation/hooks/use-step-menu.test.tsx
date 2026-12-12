import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { useStepMenu } from "./use-step-menu";
import type { StepMenuGroup } from "@/automation/types/step-menu";

const item = (id: string, disabledReason?: string) => ({
  id,
  label: id,
  hint: "",
  icon: null,
  disabledReason,
});
const items = (p: string, n: number) =>
  Array.from({ length: n }, (_, i) => item(`${p}${i}`));
const GROUPS: StepMenuGroup[] = [
  { label: "A", items: items("a", 4) },
  { label: "B", items: items("b", 4) },
];

const key = (k: string) =>
  ({ key: k, preventDefault: vi.fn() }) as unknown as KeyboardEvent & {
    preventDefault: ReturnType<typeof vi.fn>;
  };

function setup(groups = GROUPS, paginate = false) {
  const onPick = vi.fn();
  const hook = renderHook(() => useStepMenu({ groups, paginate, onPick }));
  return { ...hook, onPick };
}

describe("useStepMenu", () => {
  it("lists everything at first with the highlight on the first option", () => {
    const { result } = setup();
    expect(result.current.total).toBe(8);
    expect(result.current.at).toBe(0);
    expect(result.current.columns).toBe(true);
  });

  it("searching filters and resets the highlight", () => {
    const { result } = setup();
    act(() => result.current.setAt(5));
    act(() => result.current.setQuery("b1"));
    expect(result.current.total).toBe(1);
    expect(result.current.at).toBe(0);
    act(() => result.current.setQuery("nothing"));
    expect(result.current.total).toBe(0);
    expect(result.current.shown).toEqual([]);
  });

  it("Enter picks the highlighted option and prevents default", () => {
    const { result, onPick } = setup();
    act(() => result.current.setAt(1));
    const e = key("Enter");
    act(() => result.current.onKeyDown(e));
    expect(onPick).toHaveBeenCalledWith("a1");
    expect(e.preventDefault).toHaveBeenCalled();
  });

  it("never picks a disabled option, or anything from an empty list", () => {
    const groups = [{ label: "A", items: [item("x", "Needs setup")] }];
    const a = setup(groups);
    act(() => a.result.current.onKeyDown(key("Enter")));
    expect(a.onPick).not.toHaveBeenCalled();
    const b = setup([]);
    act(() => b.result.current.onKeyDown(key("Enter")));
    expect(b.onPick).not.toHaveBeenCalled();
  });

  it("arrows move within bounds and unrelated keys are left alone", () => {
    const { result } = setup();
    act(() => result.current.onKeyDown(key("ArrowUp")));
    expect(result.current.at).toBe(0);
    act(() => result.current.onKeyDown(key("ArrowDown")));
    expect(result.current.at).toBe(1);
    const e = key("x");
    act(() => result.current.onKeyDown(e));
    expect(e.preventDefault).not.toHaveBeenCalled();
  });

  it("left/right jump columns when shown as columns", () => {
    const { result } = setup();
    act(() => result.current.setAt(1));
    act(() => result.current.onKeyDown(key("ArrowRight")));
    expect(result.current.at).toBe(5);
  });

  it("pages when paginated and there is more than a page", () => {
    const groups = [{ label: "A", items: items("a", 14) }];
    const { result } = setup(groups, true);
    expect(result.current.pages.paged).toBe(true);
    expect(result.current.columns).toBe(false);
    act(() => result.current.toPage(1));
    expect(result.current.at).toBe(6);
    expect(result.current.inPage(5)).toBe(false);
    expect(result.current.inPage(6)).toBe(true);
    act(() => result.current.toPage(99));
    expect(result.current.at).toBe(12);
  });

  it("does not page a short list even when asked", () => {
    const { result } = setup([{ label: "A", items: items("a", 3) }], true);
    expect(result.current.pages.paged).toBe(false);
  });
});
