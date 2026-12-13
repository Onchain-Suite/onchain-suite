import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRenewalNotice } from "./use-renewal-notice";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual<object>("@/lib/utils")),
  getSelectedOrganizationId: () => org.id,
}));
const toast = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const service = vi.hoisted(() => ({ getOffer: vi.fn(), subscribe: vi.fn() }));
vi.mock("@/billing/renewal.service", () => ({ renewalService: service }));

const assign = vi.fn();

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useRenewalNotice(), { wrapper });
}

beforeEach(() => {
  org.id = "org1";
  assign.mockClear();
  toast.error.mockClear();
  service.getOffer.mockReset();
  service.subscribe.mockReset();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { origin: "https://app.test", assign },
  });
});

describe("useRenewalNotice", () => {
  it("has no notice while loading or when the read fails", async () => {
    service.getOffer.mockRejectedValue(new Error("403"));
    const { result } = setup();
    expect(result.current.notice).toBeNull();
    await waitFor(() => expect(service.getOffer).toHaveBeenCalled());
    expect(result.current.notice).toBeNull();
  });

  it("has no notice when the workspace cannot be moved", async () => {
    service.getOffer.mockResolvedValue({ available: false, reason: "lapsed" });
    const { result } = setup();
    await waitFor(() => expect(service.getOffer).toHaveBeenCalled());
    expect(result.current.notice).toBeNull();
  });

  it("starts the renewal from where the browser is, and goes to the page", async () => {
    service.getOffer.mockResolvedValue({
      available: true,
      reason: "ready",
      plan: "launch",
      planLabel: "Launch",
      cycle: "monthly",
      priceUsd: 49,
      renewsAt: "2026-12-31T00:00:00Z",
      hasCard: true,
    });
    service.subscribe.mockResolvedValue({ url: "https://stripe.test/r" });
    const { result } = setup();
    await waitFor(() => expect(result.current.notice).not.toBeNull());
    act(() => result.current.subscribe());
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://stripe.test/r")
    );
    expect(service.subscribe).toHaveBeenCalledWith("https://app.test");
  });

  it("says so when the renewal could not be started", async () => {
    service.getOffer.mockResolvedValue({
      available: true,
      reason: "ready",
      plan: "launch",
      planLabel: "Launch",
      cycle: "monthly",
      priceUsd: 49,
      renewsAt: "2026-12-31T00:00:00Z",
      hasCard: false,
    });
    service.subscribe.mockResolvedValue({});
    const { result } = setup();
    await waitFor(() => expect(result.current.notice).not.toBeNull());
    act(() => result.current.subscribe());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't start the renewal. Please try again."
      )
    );
    expect(assign).not.toHaveBeenCalled();
  });
});
