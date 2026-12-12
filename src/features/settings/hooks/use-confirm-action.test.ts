import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useConfirmAction } from "./use-confirm-action";

describe("useConfirmAction", () => {
  it("has no target until one is requested, and closes without acting", () => {
    const run = vi.fn();
    const { result } = renderHook(() => useConfirmAction<string>());
    expect(result.current.target).toBeNull();

    act(() => result.current.request("u2"));
    expect(result.current.target).toBe("u2");

    act(() => result.current.close());
    expect(result.current.target).toBeNull();
    act(() => result.current.confirm(run));
    expect(run).not.toHaveBeenCalled();
  });

  it("runs the pending target on confirm and stays open until done is called", () => {
    const run = vi.fn();
    const { result } = renderHook(() => useConfirmAction<string>());
    act(() => result.current.request("u2"));

    act(() => result.current.confirm(run));
    expect(run).toHaveBeenCalledWith("u2", expect.any(Function));
    expect(result.current.target).toBe("u2");

    act(() => run.mock.calls[0][1]());
    expect(result.current.target).toBeNull();
  });
});
