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

  it("tells the user, and charges nothing, without an organization", () => {
    org.id = null;
    const { result } = renderHook(() => usePaygTopUp());
    act(() => result.current.submit());
    expect(service.checkoutCredits).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(
      "Select a workspace to top up its usage wallet."
    );
  });

  it("clamps an out-of-range amount into range when it refuses it", () => {
    const { result } = renderHook(() => usePaygTopUp());
    for (const [bad, clamped] of [
      ["9", "10"],
      ["1001", "1000"],
      ["-3", "10"],
    ]) {
      act(() => result.current.setAmount(bad));
      act(() => result.current.submit());
      expect(result.current.amount).toBe(clamped);
    }
  });

  it("leaves an unreadable amount as typed, and still says so", () => {
    const { result } = renderHook(() => usePaygTopUp());
    for (const bad of ["", "abc"]) {
      act(() => result.current.setAmount(bad));
      act(() => result.current.submit());
      expect(result.current.amount).toBe(bad);
    }
    expect(toast.error).toHaveBeenCalledTimes(2);
  });

  describe("the ?topup= deep link", () => {
    const withParams = (query: string) => {
      nav.params = new URLSearchParams(query);
    };

    it("applies once: another URL change does not reset the amount or reopen the dialog", () => {
      withParams("tab=billing&topup=40");
      const { result, rerender } = renderHook(() => usePaygTopUp());
      expect(result.current.open).toBe(true);
      expect(result.current.amount).toBe("40");

      act(() => result.current.setAmount("75"));
      act(() => result.current.setOpen(false));

      // A new searchParams object, same topup, one more param.
      withParams("tab=billing&topup=40&section=plan");
      rerender();
      expect(result.current.open).toBe(false);
      expect(result.current.amount).toBe("75");

      // And a plain re-render with a fresh object of the same query.
      withParams("tab=billing&topup=40&section=plan");
      rerender();
      expect(result.current.open).toBe(false);
      expect(result.current.amount).toBe("75");
    });

    it("applies again for a different topup value", () => {
      withParams("topup=40");
      const { result, rerender } = renderHook(() => usePaygTopUp());
      act(() => result.current.setOpen(false));

      withParams("topup=120");
      rerender();
      expect(result.current.open).toBe(true);
      expect(result.current.amount).toBe("120");
    });

    it("applies again when the same value comes back after the parameter was removed", () => {
      withParams("topup=40");
      const { result, rerender } = renderHook(() => usePaygTopUp());
      act(() => result.current.setOpen(false));

      withParams("tab=billing");
      rerender();
      expect(result.current.open).toBe(false);

      withParams("tab=billing&topup=40");
      rerender();
      expect(result.current.open).toBe(true);
    });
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

  it("ignores a second submit while the first checkout is in flight", async () => {
    let finish: (v: { paymentUrl: string }) => void = () => undefined;
    service.checkoutCredits.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const { result } = renderHook(() => usePaygTopUp());
    act(() => {
      result.current.submit();
      result.current.submit();
    });
    expect(service.checkoutCredits).toHaveBeenCalledTimes(1);

    await act(async () => finish({ paymentUrl: "https://pay.test" }));
    await waitFor(() => expect(result.current.isStarting).toBe(false));

    // Once settled, a new submit goes through again.
    service.checkoutCredits.mockResolvedValue({
      paymentUrl: "https://pay.test",
    });
    await act(async () => result.current.submit());
    expect(service.checkoutCredits).toHaveBeenCalledTimes(2);
  });

  it("can submit again after a failed checkout", async () => {
    service.checkoutCredits.mockRejectedValueOnce(new Error("down"));
    const { result } = renderHook(() => usePaygTopUp());
    await act(async () => result.current.submit());
    await waitFor(() => expect(result.current.isStarting).toBe(false));
    service.checkoutCredits.mockResolvedValue({
      paymentUrl: "https://pay.test",
    });
    await act(async () => result.current.submit());
    expect(service.checkoutCredits).toHaveBeenCalledTimes(2);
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
