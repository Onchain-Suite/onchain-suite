import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePaygTopUp } from "./use-payg-top-up";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual<object>("@/lib/utils")),
  getSelectedOrganizationId: () => org.id,
}));
const nav = vi.hoisted(() => ({ params: null as URLSearchParams | null }));
vi.mock("next/navigation", () => ({ useSearchParams: () => nav.params }));
const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({ checkoutCredits: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));
const checkout = vi.hoisted(() => ({ openCheckoutInNewTab: vi.fn() }));
vi.mock("@/billing/checkout", async () => ({
  ...(await vi.importActual<object>("@/billing/checkout")),
  ...checkout,
}));

const assign = vi.fn();

beforeEach(() => {
  org.id = "org1";
  nav.params = null;
  assign.mockClear();
  toast.error.mockClear();
  service.checkoutCredits.mockReset();
  checkout.openCheckoutInNewTab.mockReset().mockReturnValue(true);
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { origin: "https://app.test", assign },
  });
});

describe("usePaygTopUp", () => {
  it("starts closed with the default amount", () => {
    const { result } = renderHook(() => usePaygTopUp());
    expect(result.current.open).toBe(false);
    expect(result.current.amount).toBe("25");
  });

  it("opens prefilled from a ?topup= deep link, clamped", () => {
    nav.params = new URLSearchParams("topup=3.2");
    const { result } = renderHook(() => usePaygTopUp());
    expect(result.current.open).toBe(true);
    expect(result.current.amount).toBe("10");
  });

  it("ignores a ?topup= that is not a number", () => {
    nav.params = new URLSearchParams("topup=lots");
    const { result } = renderHook(() => usePaygTopUp());
    expect(result.current.open).toBe(false);
    expect(result.current.amount).toBe("25");
  });

  it("refuses an out-of-range amount without calling the backend", () => {
    const { result } = renderHook(() => usePaygTopUp());
    for (const bad of ["9", "1001", "", "abc"]) {
      act(() => result.current.setAmount(bad));
      act(() => result.current.submit());
    }
    expect(toast.error).toHaveBeenCalledTimes(4);
    expect(toast.error).toHaveBeenCalledWith(
      "Enter an amount between $10 and $1,000"
    );
    expect(service.checkoutCredits).not.toHaveBeenCalled();
  });

  it("does nothing, silently, without an organization", () => {
    org.id = null;
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.submit());
    expect(service.checkoutCredits).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("opens the payment page and closes the dialog on success", async () => {
    service.checkoutCredits.mockResolvedValue({
      paymentUrl: "https://pay.test",
    });
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.openDialog());
    act(() => result.current.submit());
    expect(result.current.isStarting).toBe(true);
    await waitFor(() => expect(result.current.open).toBe(false));
    expect(service.checkoutCredits).toHaveBeenCalledWith(
      { organizationId: "org1", amountUsd: 25 },
      { orgId: "org1" }
    );
    expect(checkout.openCheckoutInNewTab).toHaveBeenCalledWith(
      "https://pay.test"
    );
    expect(result.current.isStarting).toBe(false);
  });

  it("navigates in place when the new tab was blocked", async () => {
    checkout.openCheckoutInNewTab.mockReturnValue(false);
    service.checkoutCredits.mockResolvedValue({
      paymentUrl: "https://pay.test",
    });
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.submit());
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://pay.test")
    );
  });

  it("keeps the dialog open and says so when no payment URL came back", async () => {
    service.checkoutCredits.mockResolvedValue({ paymentUrl: 5 });
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.openDialog());
    act(() => result.current.submit());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Checkout could not be started. Please try again."
      )
    );
    expect(result.current.open).toBe(true);
    expect(result.current.isStarting).toBe(false);
    expect(assign).not.toHaveBeenCalled();
  });

  it("shows a failure and can be tried again", async () => {
    service.checkoutCredits.mockRejectedValueOnce(new Error("flaky"));
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.submit());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("flaky"));
    await waitFor(() => expect(result.current.isStarting).toBe(false));

    service.checkoutCredits.mockRejectedValueOnce("nope");
    act(() => result.current.submit());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Checkout could not be started.")
    );
    expect(service.checkoutCredits).toHaveBeenCalledTimes(2);
  });
});
