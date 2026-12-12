import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PerformancePoint } from "../types/performance-chart";
import type { IsDayInWindowParams } from "../utils/chart-window";
import { useChartWindowDrag } from "./use-chart-window-drag";

const data: PerformancePoint[] = [
  { date: "2026-12-01", entries: 1, completed: 0 },
  { date: "2026-12-02", entries: 1, completed: 0 },
  { date: "2026-12-03", entries: 1, completed: 0 },
];
const at = (i: unknown) => ({ activeTooltipIndex: i }) as never;
const none: IsDayInWindowParams = { from: null, to: null };

const setup = (selected = none) => {
  const onSelectWindow = vi.fn();
  const hook = renderHook(() =>
    useChartWindowDrag({ data, selected, onSelectWindow })
  );
  return { hook, onSelectWindow };
};

describe("useChartWindowDrag", () => {
  it("selects one day on a click (down then up, no move)", () => {
    const { hook, onSelectWindow } = setup();
    act(() => hook.result.current.onMouseDown(at(1)));
    act(() => hook.result.current.onMouseUp());
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-02T00:00:00.000Z",
      to: "2026-12-03T00:00:00.000Z",
    });
  });

  it("selects the dragged range and shades it while dragging", () => {
    const { hook, onSelectWindow } = setup();
    act(() => hook.result.current.onMouseDown(at(2)));
    act(() => hook.result.current.onMouseMove(at(0)));
    expect(hook.result.current.shaded).toEqual({
      first: "2026-12-01",
      last: "2026-12-03",
    });
    act(() => hook.result.current.onMouseUp());
    expect(onSelectWindow).toHaveBeenCalledWith({
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-04T00:00:00.000Z",
    });
    expect(hook.result.current.shaded).toBeNull();
  });

  it("ignores a non-index pointer position and a mouseup with no drag", () => {
    const { hook, onSelectWindow } = setup();
    act(() => hook.result.current.onMouseDown(at(undefined)));
    act(() => hook.result.current.onMouseMove(at("x")));
    act(() => hook.result.current.onMouseUp());
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("cancels on mouse leave without selecting", () => {
    const { hook, onSelectWindow } = setup();
    act(() => hook.result.current.onMouseDown(at(0)));
    act(() => hook.result.current.onMouseLeave());
    act(() => hook.result.current.onMouseUp());
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("does not select when the drag index is off the data", () => {
    const { hook, onSelectWindow } = setup();
    act(() => hook.result.current.onMouseDown(at(9)));
    act(() => hook.result.current.onMouseUp());
    expect(onSelectWindow).not.toHaveBeenCalled();
  });

  it("shades the already-selected window when idle", () => {
    const { hook } = setup({
      from: "2026-12-02T00:00:00.000Z",
      to: "2026-12-04T00:00:00.000Z",
    });
    expect(hook.result.current.shaded).toEqual({
      first: "2026-12-02",
      last: "2026-12-03",
    });
  });
});
