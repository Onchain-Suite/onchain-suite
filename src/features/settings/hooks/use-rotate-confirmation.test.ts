import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useRotateConfirmation } from "./use-rotate-confirmation";

describe("useRotateConfirmation", () => {
  it("creates a missing secret in one click", () => {
    const onRotate = vi.fn();
    const { result } = renderHook(() => useRotateConfirmation(onRotate));
    act(() => result.current.requestRotate("development", false));
    expect(onRotate).toHaveBeenCalledWith("development");
    expect(result.current.confirming).toBeNull();
  });

  it("asks first, then rotates on the second click", () => {
    const onRotate = vi.fn();
    const { result } = renderHook(() => useRotateConfirmation(onRotate));
    act(() => result.current.requestRotate("production", true));
    expect(onRotate).not.toHaveBeenCalled();
    expect(result.current.confirming).toBe("production");

    act(() => result.current.requestRotate("production", true));
    expect(onRotate).toHaveBeenCalledWith("production");
    expect(result.current.confirming).toBeNull();
  });

  it("moves the confirmation when another environment is clicked", () => {
    const onRotate = vi.fn();
    const { result } = renderHook(() => useRotateConfirmation(onRotate));
    act(() => result.current.requestRotate("production", true));
    act(() => result.current.requestRotate("development", true));
    expect(onRotate).not.toHaveBeenCalled();
    expect(result.current.confirming).toBe("development");
  });
});
