import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useFlowCanvas } from "./use-flow-canvas";
import { useCanvasMenuStore } from "@/automation/stores/canvas-menu-store";
import type { FlowTree } from "@/automation/utils/flow-tree";

const EMPTY = {
  roots: [],
  lanes: [],
  detached: [],
  split: false,
  path: { steps: [], tails: [] },
} as unknown as FlowTree;

function setup() {
  const onSelect = vi.fn();
  const hook = renderHook(() => useFlowCanvas({ tree: EMPTY, onSelect }));
  return { ...hook, onSelect };
}

const keyEvent = (k: string, same = true) => {
  const el = document.createElement("div");
  return {
    key: k,
    target: same ? el : document.createElement("span"),
    currentTarget: el,
    preventDefault: vi.fn(),
  } as never;
};

beforeEach(() => useCanvasMenuStore.getState().reset());

describe("useFlowCanvas", () => {
  it("starts at 100%", () => {
    expect(setup().result.current.zoom).toBe(1);
  });

  it("zoom steps are clamped and reset returns to 100%", () => {
    const { result } = setup();
    for (let i = 0; i < 10; i++) act(() => result.current.zoomOut());
    expect(result.current.zoom).toBe(0.4);
    for (let i = 0; i < 20; i++) act(() => result.current.zoomIn());
    expect(result.current.zoom).toBe(1.25);
    act(() => result.current.resetZoom());
    expect(result.current.zoom).toBe(1);
  });

  it("keys zoom only when the canvas itself is the target", () => {
    const { result } = setup();
    act(
      () =>
        (result.current.scrollerRef.current = document.createElement(
          "div"
        ) as never)
    );
    act(() => result.current.handlers.onKeyDown(keyEvent("-", false)));
    expect(result.current.zoom).toBe(1);
    act(() => result.current.handlers.onKeyDown(keyEvent("-")));
    expect(result.current.zoom).toBe(0.9);
  });

  it("ignores keys when there is no scroller", () => {
    const { result } = setup();
    act(() => result.current.handlers.onKeyDown(keyEvent("-")));
    expect(result.current.zoom).toBe(1);
  });

  it("wheel zooms only with ctrl or cmd", () => {
    const { result } = setup();
    const plain = {
      ctrlKey: false,
      metaKey: false,
      deltaY: 100,
      preventDefault: vi.fn(),
    };
    act(() => result.current.handlers.onWheel(plain as never));
    expect(result.current.zoom).toBe(1);
    expect(plain.preventDefault).not.toHaveBeenCalled();
    const ctrl = { ...plain, ctrlKey: true, preventDefault: vi.fn() };
    act(() => result.current.handlers.onWheel(ctrl as never));
    expect(result.current.zoom).toBe(0.8);
    expect(ctrl.preventDefault).toHaveBeenCalled();
  });

  it("clicking the bare canvas or stage deselects; clicking a child does not", () => {
    const { result, onSelect } = setup();
    const el = document.createElement("div");
    const stage = document.createElement("div");
    stage.className = "ab-stage";
    const child = document.createElement("div");
    result.current.handlers.onClick({ target: el, currentTarget: el } as never);
    result.current.handlers.onClick({
      target: stage,
      currentTarget: el,
    } as never);
    expect(onSelect).toHaveBeenCalledTimes(2);
    result.current.handlers.onClick({
      target: child,
      currentTarget: el,
    } as never);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("fit without a mounted canvas does nothing", () => {
    const { result } = setup();
    act(() => result.current.fit());
    expect(result.current.zoom).toBe(1);
  });

  it("resets the open canvas menu on unmount", () => {
    const { unmount } = setup();
    useCanvasMenuStore.getState().setMenuAt("k");
    unmount();
    expect(useCanvasMenuStore.getState().menuAt).toBeNull();
  });
});
