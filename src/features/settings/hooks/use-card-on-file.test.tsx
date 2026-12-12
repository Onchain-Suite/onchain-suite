import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCardOnFile } from "./use-card-on-file";

const nav = vi.hoisted(() => ({
  replace: vi.fn(),
  params: null as URLSearchParams | null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => nav.params,
}));
const toast = vi.hoisted(() => ({
  error: vi.fn(),
  message: vi.fn(),
  success: vi.fn(),
}));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({
  getCardOnFile: vi.fn(),
  startCardSetup: vi.fn(),
  billingPortal: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

const assign = vi.fn();

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCardOnFile(), { wrapper });
}

beforeEach(() => {
  nav.params = null;
  nav.replace.mockClear();
  assign.mockClear();
  Object.values(toast).forEach((fn) => fn.mockClear());
  Object.values(service).forEach((fn) => fn.mockReset());
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { origin: "https://app.test", assign },
  });
});

describe("useCardOnFile", () => {
  it("reads no card as no card, with the add action and no waiting", async () => {
    service.getCardOnFile.mockResolvedValue({ hasCard: false });
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.view.hasCard).toBe(false);
    expect(result.current.isSaving).toBe(false);
  });

  it("reports a failed read", async () => {
    service.getCardOnFile.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it("starts the hosted card setup with return URLs on the billing tab", async () => {
    service.getCardOnFile.mockResolvedValue({ hasCard: false });
    service.startCardSetup.mockResolvedValue({ url: "https://stripe.test/s" });
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.runAction());
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://stripe.test/s")
    );
    expect(service.startCardSetup).toHaveBeenCalledWith({
      successUrl: "https://app.test/settings?tab=billing&card=added",
      cancelUrl: "https://app.test/settings?tab=billing&card=cancelled",
    });
    expect(service.billingPortal).not.toHaveBeenCalled();
  });

  it("says so when the setup page URL is missing", async () => {
    service.getCardOnFile.mockResolvedValue({ hasCard: false });
    service.startCardSetup.mockResolvedValue({});
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.runAction());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(assign).not.toHaveBeenCalled();
  });

  it("opens Stripe's portal for a subscription's card", async () => {
    service.getCardOnFile.mockResolvedValue({
      hasCard: true,
      source: "subscription",
      brand: "visa",
      last4: "4242",
    });
    service.billingPortal.mockResolvedValue({ url: "https://portal.test" });
    const { result } = setup();
    await waitFor(() => expect(result.current.view.action).toBe("portal"));
    act(() => result.current.runAction());
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://portal.test")
    );
    expect(service.startCardSetup).not.toHaveBeenCalled();
  });

  it("waits on ?card=added, then confirms the card and stops", async () => {
    nav.params = new URLSearchParams("card=added");
    service.getCardOnFile.mockResolvedValue({ hasCard: false });
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isSaving).toBe(true);
    expect(nav.replace).toHaveBeenCalled();

    service.getCardOnFile.mockResolvedValue({
      hasCard: true,
      brand: "visa",
      last4: "1111",
    });
    await waitFor(
      () => expect(toast.success).toHaveBeenCalledWith("Card saved."),
      {
        timeout: 5000,
      }
    );
    expect(result.current.isSaving).toBe(false);
  }, 10_000);

  it("does not wait on a plain visit", async () => {
    service.getCardOnFile.mockResolvedValue({ hasCard: false });
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isSaving).toBe(false);
    expect(service.getCardOnFile).toHaveBeenCalledTimes(1);
  });
});
