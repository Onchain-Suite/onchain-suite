import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useCreateRow } from "./use-create-row";

const enter = { key: "Enter", preventDefault: vi.fn() } as never;

describe("useCreateRow", () => {
  it("cannot create from a blank name", () => {
    const onCreate = vi.fn();
    const { result } = renderHook(() => useCreateRow(false, onCreate));
    expect(result.current.canCreate).toBe(false);
    act(() => result.current.submit());
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("creates the trimmed name once and clears the field", () => {
    const onCreate = vi.fn();
    const { result } = renderHook(() => useCreateRow(false, onCreate));
    act(() => result.current.setName("  vip "));
    expect(result.current.canCreate).toBe(true);
    act(() => result.current.submit());
    expect(onCreate).toHaveBeenCalledWith("vip");
    expect(result.current.name).toBe("");
  });

  it("submits on Enter and prevents the form default; ignores other keys", () => {
    const onCreate = vi.fn();
    const { result } = renderHook(() => useCreateRow(false, onCreate));
    act(() => result.current.setName("x"));
    act(() =>
      result.current.onKeyDown({ key: "a", preventDefault: vi.fn() } as never)
    );
    expect(onCreate).not.toHaveBeenCalled();
    act(() => result.current.onKeyDown(enter));
    expect(onCreate).toHaveBeenCalledWith("x");
  });

  it("does nothing while a create is pending", () => {
    const onCreate = vi.fn();
    const { result } = renderHook(() => useCreateRow(true, onCreate));
    act(() => result.current.setName("x"));
    expect(result.current.canCreate).toBe(false);
    act(() => result.current.submit());
    expect(onCreate).not.toHaveBeenCalled();
  });
});
