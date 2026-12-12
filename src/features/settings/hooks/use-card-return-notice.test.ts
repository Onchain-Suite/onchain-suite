import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCardReturnNotice } from "./use-card-return-notice";

const nav = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
}));
const toast = vi.hoisted(() => ({ message: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => {
  nav.replace.mockClear();
  toast.message.mockClear();
});

describe("useCardReturnNotice", () => {
  it("does nothing on a plain visit", () => {
    renderHook(() => useCardReturnNotice(null));
    expect(nav.replace).not.toHaveBeenCalled();
    expect(toast.message).not.toHaveBeenCalled();
  });

  it("says a cancelled setup was cancelled, once, and cleans the address", () => {
    const { rerender } = renderHook(() => useCardReturnNotice("cancelled"));
    rerender();
    expect(toast.message).toHaveBeenCalledTimes(1);
    expect(toast.message).toHaveBeenCalledWith("Card setup cancelled.");
    expect(nav.replace).toHaveBeenCalledWith("/settings?tab=billing", {
      scroll: false,
    });
  });

  it("cleans the address without a toast after a successful setup", () => {
    renderHook(() => useCardReturnNotice("added"));
    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(toast.message).not.toHaveBeenCalled();
  });

  it("cleans the address for an unknown marker without a toast", () => {
    renderHook(() => useCardReturnNotice("whatever"));
    expect(nav.replace).toHaveBeenCalledTimes(1);
    expect(toast.message).not.toHaveBeenCalled();
  });
});
