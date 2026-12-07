import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import {
  useCanvasMenuStore,
  useIsCanvasMenuOpen,
  useSetCanvasMenu,
} from "./canvas-menu-store";

beforeEach(() => useCanvasMenuStore.getState().reset());

describe("canvas menu store", () => {
  it("starts with nothing open", () => {
    expect(useCanvasMenuStore.getState().menuAt).toBeNull();
  });
  it("setMenuAt opens one menu and replaces the previous", () => {
    useCanvasMenuStore.getState().setMenuAt("a");
    useCanvasMenuStore.getState().setMenuAt("b");
    expect(useCanvasMenuStore.getState().menuAt).toBe("b");
  });
  it("setMenuAt(null) closes", () => {
    useCanvasMenuStore.getState().setMenuAt("a");
    useCanvasMenuStore.getState().setMenuAt(null);
    expect(useCanvasMenuStore.getState().menuAt).toBeNull();
  });
  it("reset closes", () => {
    useCanvasMenuStore.getState().setMenuAt("a");
    useCanvasMenuStore.getState().reset();
    expect(useCanvasMenuStore.getState().menuAt).toBeNull();
  });
  it("useIsCanvasMenuOpen is true only for the open key", () => {
    const a = renderHook(() => useIsCanvasMenuOpen("a"));
    const b = renderHook(() => useIsCanvasMenuOpen("b"));
    const set = renderHook(() => useSetCanvasMenu());
    expect(a.result.current).toBe(false);
    act(() => set.result.current("a"));
    expect(a.result.current).toBe(true);
    expect(b.result.current).toBe(false);
    act(() => set.result.current(null));
    expect(a.result.current).toBe(false);
  });
  it("an empty-string key is distinct from closed", () => {
    const e = renderHook(() => useIsCanvasMenuOpen(""));
    expect(e.result.current).toBe(false);
    act(() => useCanvasMenuStore.getState().setMenuAt(""));
    expect(e.result.current).toBe(true);
  });
});
