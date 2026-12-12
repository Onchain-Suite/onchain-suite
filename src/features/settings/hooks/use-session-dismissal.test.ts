import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSessionDismissal } from "./use-session-dismissal";

const KEY = "test.dismissal";

beforeEach(() => window.sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("useSessionDismissal", () => {
  it("starts undismissed and reads an existing flag", () => {
    expect(
      renderHook(() => useSessionDismissal(KEY)).result.current.dismissed
    ).toBe(false);
    window.sessionStorage.setItem(KEY, "1");
    expect(
      renderHook(() => useSessionDismissal(KEY)).result.current.dismissed
    ).toBe(true);
  });

  it("ignores any stored value other than 1", () => {
    window.sessionStorage.setItem(KEY, "0");
    expect(
      renderHook(() => useSessionDismissal(KEY)).result.current.dismissed
    ).toBe(false);
  });

  it("dismiss writes storage and updates every subscriber", () => {
    const a = renderHook(() => useSessionDismissal(KEY));
    const b = renderHook(() => useSessionDismissal(KEY));
    act(() => a.result.current.dismiss());
    expect(window.sessionStorage.getItem(KEY)).toBe("1");
    expect(a.result.current.dismissed).toBe(true);
    expect(b.result.current.dismissed).toBe(true);
  });

  it("keeps keys independent", () => {
    const a = renderHook(() => useSessionDismissal("test.a"));
    const b = renderHook(() => useSessionDismissal("test.b"));
    act(() => a.result.current.dismiss());
    expect(b.result.current.dismissed).toBe(false);
  });

  it("still dismisses when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("private mode");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("private mode");
    });
    const { result } = renderHook(() => useSessionDismissal("test.private"));
    expect(result.current.dismissed).toBe(false);
    act(() => result.current.dismiss());
    expect(result.current.dismissed).toBe(true);
  });
});
