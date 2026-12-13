import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useBillingPortal } from "./use-billing-portal";

const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({ billingPortal: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

const assign = vi.fn();

beforeEach(() => {
  assign.mockClear();
  toast.error.mockClear();
  service.billingPortal.mockReset();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { origin: "https://app.test", assign },
  });
});

describe("useBillingPortal", () => {
  it("goes to the portal and is not opening afterwards", async () => {
    service.billingPortal.mockResolvedValue({ url: "https://portal.test" });
    const { result } = renderHook(() => useBillingPortal());
    await act(() => result.current.open());
    expect(assign).toHaveBeenCalledWith("https://portal.test");
    expect(result.current.isOpening).toBe(false);
  });

  it("says so when no URL came back", async () => {
    service.billingPortal.mockResolvedValue({});
    const { result } = renderHook(() => useBillingPortal());
    await act(() => result.current.open());
    expect(assign).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't open billing management. Please try again."
    );
  });

  it("shows the error and can be tried again after a failure", async () => {
    service.billingPortal.mockRejectedValueOnce(new Error("refused"));
    const { result } = renderHook(() => useBillingPortal());
    await act(() => result.current.open());
    expect(toast.error).toHaveBeenCalledWith("refused");
    await waitFor(() => expect(result.current.isOpening).toBe(false));

    service.billingPortal.mockResolvedValueOnce({ url: "https://portal.test" });
    await act(() => result.current.open());
    expect(assign).toHaveBeenCalledWith("https://portal.test");
  });

  it("uses the fallback for a rejection that is not an Error", async () => {
    service.billingPortal.mockRejectedValue("nope");
    const { result } = renderHook(() => useBillingPortal());
    await act(() => result.current.open());
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't open billing management."
    );
  });
});
