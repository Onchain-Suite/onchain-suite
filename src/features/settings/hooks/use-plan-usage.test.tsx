import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePlanUsage } from "./use-plan-usage";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual<object>("@/lib/utils")),
  getSelectedOrganizationId: () => org.id,
}));
const service = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getUsage: vi.fn(),
  getPlan: vi.fn(),
  getPlanUsage: vi.fn(),
  getSubscription: vi.fn(),
}));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePlanUsage(), { wrapper });
}

beforeEach(() => {
  org.id = "org1";
  Object.values(service).forEach((fn) => fn.mockReset());
  service.getOverview.mockResolvedValue({});
  service.getUsage.mockResolvedValue({});
  service.getPlan.mockResolvedValue({});
  service.getPlanUsage.mockResolvedValue({});
  service.getSubscription.mockResolvedValue({ hasSubscription: false });
});

describe("usePlanUsage", () => {
  it("shows an ellipsis for the plan while it loads", () => {
    const { result } = setup();
    expect(result.current.plan.planName).toBe("…");
    expect(result.current.usage.state).toBe("loading");
  });

  it("uses the org's canonical plan, with a $0 price kept as $0", async () => {
    service.getPlanUsage.mockResolvedValue({
      plan: { key: "payg", label: "Pay as you go", monthlyPrice: 0 },
    });
    service.getOverview.mockResolvedValue({ plan: "pro", price: "$49" });
    const { result } = setup();
    await waitFor(() =>
      expect(result.current.plan.planName).toBe("Pay as you go")
    );
    expect(result.current.plan.priceLabel).toBe("$0.00 / mo");
    expect(result.current.plan.billingCycleLabel).toBe("Monthly");
    expect(result.current.plan.planKey).toBe("payg");
  });

  it("has no plan name, and no plan key, when nothing names the plan", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.usage.state).not.toBe("loading"));
    expect(result.current.plan.planName).toBeNull();
    expect(result.current.plan.planKey).toBe("");
  });

  it("asks the plan endpoint only when the overview names no plan", async () => {
    service.getOverview.mockResolvedValue({ plan: "pro" });
    setup();
    await waitFor(() => expect(service.getPlanUsage).toHaveBeenCalled());
    expect(service.getPlan).not.toHaveBeenCalled();

    service.getOverview.mockResolvedValue({});
    service.getPlan.mockResolvedValue({ plan: { name: "growth" } });
    const { result } = setup();
    await waitFor(() => expect(result.current.plan.planName).toBe("Growth"));
  });

  it("falls back to the legacy free tier when billing is unavailable", async () => {
    service.getOverview.mockRejectedValue(
      new Error("Billing is not available")
    );
    const { result } = setup();
    await waitFor(() =>
      expect(result.current.plan.planName).toBe("Free (legacy)")
    );
    expect(result.current.usage.state).toBe("free");
  });

  it("reads the subscription lifecycle for the status", async () => {
    service.getSubscription.mockResolvedValue({
      hasSubscription: true,
      status: "active",
      cancelAtPeriodEnd: false,
    });
    const { result } = setup();
    await waitFor(() =>
      expect(result.current.plan.status).toMatchObject({
        label: "Active",
        tone: "success",
      })
    );
  });

  it("keeps price and cycle unknown (null) when nothing says", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.usage.state).not.toBe("loading"));
    expect(result.current.plan.priceLabel).toBeNull();
    expect(result.current.plan.billingCycleLabel).toBeNull();
    expect(result.current.plan.status.label).toBe("");
  });

  it("turns the org's meters into usage rows", async () => {
    service.getPlanUsage.mockResolvedValue({
      meters: { contacts: { used: 0, limit: 1000, percent: 0, status: "ok" } },
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.usage.state).toBe("rows"));
    expect(result.current.usage.rows).toEqual([
      { key: "contacts", label: "Contacts", used: 0, limit: 1000 },
    ]);
  });
});
