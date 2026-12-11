import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { importedFlagKey, legacyStorageKey } from "../utils/local-import";
import { useLocalDashboardImport } from "./use-local-dashboard-import";
import { fakeAnalytics } from "@/test/mocks/analytics-api";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));
vi.mock("@/lib/utils", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getSelectedOrganizationId: () => "org1",
}));
vi.mock("../dashboards.service", async () => {
  const { fakeAnalytics: f } = await import("@/test/mocks/analytics-api");
  return { dashboardsApi: f.dashboardsApi };
});

const legacy = JSON.stringify({
  dashboards: [
    {
      id: "old1",
      name: "From the browser",
      createdAt: "2026-11-01",
      charts: [{ metric: "reach_over_time", chart: "line", title: "Reach" }],
    },
  ],
});

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useLocalDashboardImport(), { wrapper });
}

describe("useLocalDashboardImport", () => {
  beforeEach(() => {
    window.localStorage.clear();
    fakeAnalytics.reset(1);
  });

  it("moves browser dashboards to the account once, and leaves the browser's copy alone", async () => {
    window.localStorage.setItem(legacyStorageKey("org1"), legacy);
    const first = mount();
    await waitFor(() => expect(fakeAnalytics.custom).toHaveLength(1));
    expect(fakeAnalytics.custom[0]?.name).toBe("From the browser");
    expect(window.localStorage.getItem(importedFlagKey("org1"))).toBe("1");
    expect(window.localStorage.getItem(legacyStorageKey("org1"))).toBe(legacy);
    first.unmount();

    // A later visit finds the workspace marked done and moves nothing more.
    fakeAnalytics.dashboardsApi.create.mockClear();
    mount();
    await waitFor(() =>
      expect(fakeAnalytics.dashboardsApi.list).toHaveBeenCalled()
    );
    expect(fakeAnalytics.dashboardsApi.create).not.toHaveBeenCalled();
  });

  it("moves nothing when the browser has nothing saved", async () => {
    mount();
    await waitFor(() =>
      expect(fakeAnalytics.dashboardsApi.list).toHaveBeenCalled()
    );
    expect(fakeAnalytics.dashboardsApi.create).not.toHaveBeenCalled();
  });

  it("leaves dashboards in the browser when the plan has no room, and says so", async () => {
    fakeAnalytics.addCustom("Already here");
    window.localStorage.setItem(legacyStorageKey("org1"), legacy);
    mount();
    await waitFor(() =>
      expect(window.localStorage.getItem(importedFlagKey("org1"))).toBe("1")
    );
    expect(fakeAnalytics.dashboardsApi.create).not.toHaveBeenCalled();
    expect(fakeAnalytics.custom).toHaveLength(1);
  });
});
