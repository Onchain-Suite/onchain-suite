import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCardSaveWatch } from "./use-card-save-watch";

const toast = vi.hoisted(() => ({ success: vi.fn(), message: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const stopWaiting = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  stopWaiting.mockClear();
  toast.success.mockClear();
  toast.message.mockClear();
});
afterEach(() => vi.useRealTimers());

describe("useCardSaveWatch", () => {
  it("does nothing when not waiting", () => {
    renderHook(() =>
      useCardSaveWatch({ waiting: false, hasCard: false, stopWaiting })
    );
    act(() => vi.advanceTimersByTime(60_000));
    expect(stopWaiting).not.toHaveBeenCalled();
    expect(toast.message).not.toHaveBeenCalled();
  });

  it("confirms the card once and stops waiting when it appears", () => {
    const { rerender } = renderHook(
      (hasCard: boolean) =>
        useCardSaveWatch({ waiting: true, hasCard, stopWaiting }),
      { initialProps: false }
    );
    rerender(true);
    expect(toast.success).toHaveBeenCalledWith("Card saved.");
    expect(stopWaiting).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(60_000));
    expect(toast.message).not.toHaveBeenCalled();
  });

  it("gives up after 15 seconds with a softer message", () => {
    renderHook(() =>
      useCardSaveWatch({ waiting: true, hasCard: false, stopWaiting })
    );
    act(() => vi.advanceTimersByTime(14_999));
    expect(stopWaiting).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(stopWaiting).toHaveBeenCalledTimes(1);
    expect(toast.message).toHaveBeenCalledWith(
      "Card saved - it may take a moment to appear here."
    );
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("clears the timer when it unmounts", () => {
    const { unmount } = renderHook(() =>
      useCardSaveWatch({ waiting: true, hasCard: false, stopWaiting })
    );
    unmount();
    act(() => vi.advanceTimersByTime(60_000));
    expect(stopWaiting).not.toHaveBeenCalled();
    expect(toast.message).not.toHaveBeenCalled();
  });
});
