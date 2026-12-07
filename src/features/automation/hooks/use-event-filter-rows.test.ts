import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useEventFilterRows } from "./use-event-filter-rows";
import type { EventWhere } from "@/automation/contracts";

const a: EventWhere[] = [{ path: "a", op: "eq", value: "1" }];
const b: EventWhere[] = [{ path: "b", op: "eq", value: "2" }];

describe("useEventFilterRows", () => {
  it("starts with one row per stored filter", () => {
    const { result } = renderHook(() => useEventFilterRows(a, vi.fn()));
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0]?.path).toBe("a");
  });

  it("commits only the wire shape, keeping a blank draft row locally", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useEventFilterRows(value, onChange),
      { initialProps: { value: [] as EventWhere[] } }
    );
    const blank = { id: "x", path: "", op: "eq" as const, value: "" };
    act(() => result.current.commit([blank]));
    expect(onChange).toHaveBeenCalledWith([]);
    rerender({ value: [] });
    expect(result.current.rows).toEqual([blank]);
  });

  it("rebuilds the rows when the stored list changes underneath", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useEventFilterRows(value, vi.fn()),
      { initialProps: { value: a } }
    );
    rerender({ value: b });
    expect(result.current.rows[0]?.path).toBe("b");
  });
});
