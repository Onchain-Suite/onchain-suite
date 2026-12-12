import {
  QueryClient,
  QueryClientProvider,
  queryOptions,
} from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRevenueEvents } from "./use-revenue-events";
import {
  type ProjectSettingsFormData,
  projectSettingsService,
} from "@/settings/project-settings.service";

const org = vi.hoisted(() => ({ id: "org-1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const catalog = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@/integrations", () => ({
  connectionsQueries: {
    eventsCatalog: (orgId: string | null) =>
      queryOptions({
        queryKey: ["events", "catalog", orgId],
        retry: false,
        queryFn: () => catalog.fetch(orgId),
      }),
  },
}));

const get = vi.spyOn(projectSettingsService, "getProjectSettings");
const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings = (
  revenueEvents?: ProjectSettingsFormData["revenueEvents"]
): ProjectSettingsFormData => ({
  name: "Acme",
  email: "a@acme.test",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "ACME",
  primaryChains: ["ethereum"],
  contractAddresses: [],
  treasuryWallets: [],
  teamWallets: [],
  revenueEvents,
});

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useRevenueEvents(), { wrapper });
}

const loaded = async (result: ReturnType<typeof setup>["result"]) =>
  waitFor(() => expect(result.current.ready).toBe(true));

describe("useRevenueEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    org.id = "org-1";
    get.mockReset();
    save.mockReset();
    get.mockResolvedValue(
      settings([{ eventName: "trade", amountField: "usd" }])
    );
    catalog.fetch.mockResolvedValue({
      events: [{ event: "a" }, { event: "b" }],
    });
  });

  it("is not ready and has no rows before the settings load", () => {
    const { result } = setup();
    expect(result.current.ready).toBe(false);
    expect(result.current.rows).toEqual([]);
    expect(result.current.isDirty).toBe(false);
  });

  it("is loading, then reports a failed read as an error, and retries", async () => {
    get.mockRejectedValueOnce(new Error("down"));
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.ready).toBe(false);

    act(() => result.current.retry());
    await loaded(result);
    expect(result.current.isError).toBe(false);
  });

  it("shows the saved events and the catalog names, with no edits", async () => {
    const { result } = setup();
    await loaded(result);
    expect(result.current.rows).toEqual([
      { id: "saved-0", eventName: "trade", amountField: "usd" },
    ]);
    await waitFor(() =>
      expect(result.current.catalogNames).toEqual(["a", "b"])
    );
    expect(result.current.isDirty).toBe(false);
    expect(result.current.hasIssues).toBe(false);
  });

  it("copes with no revenueEvents field and a failed catalog", async () => {
    get.mockResolvedValue(settings(undefined));
    catalog.fetch.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await loaded(result);
    expect(result.current.rows).toEqual([]);
    expect(result.current.catalogNames).toEqual([]);
  });

  it("adds, edits and removes rows, and discards back to saved", async () => {
    const { result } = setup();
    await loaded(result);
    act(() => result.current.addRow());
    act(() => result.current.addRow());
    expect(result.current.rows.map((r) => r.id)).toEqual([
      "saved-0",
      "new-0",
      "new-1",
    ]);
    expect(result.current.isDirty).toBe(true);
    act(() => result.current.updateRow("new-0", { eventName: "mint" }));
    expect(result.current.rows[1].eventName).toBe("mint");
    act(() => result.current.removeRow("new-1"));
    expect(result.current.rows).toHaveLength(2);
    act(() => result.current.discard());
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.isDirty).toBe(false);
  });

  it("indexes validation issues by row and by list", async () => {
    const { result } = setup();
    await loaded(result);
    act(() => result.current.addRow());
    act(() => result.current.updateRow("new-0", { eventName: "has space" }));
    expect(result.current.hasIssues).toBe(true);
    expect(result.current.rowErrors[1]?.eventName).toMatch(/Letters, numbers/);
    expect(result.current.rowErrors[0]).toBeUndefined();
    act(() => result.current.updateRow("new-0", { eventName: "TRADE" }));
    expect(result.current.rowErrors[1]?.eventName).toMatch(/already listed/);
  });

  it("blocks adding at the limit of 50", async () => {
    get.mockResolvedValue(
      settings(Array.from({ length: 50 }, (_, i) => ({ eventName: `e${i}` })))
    );
    const { result } = setup();
    await loaded(result);
    expect(result.current.atLimit).toBe(true);
  });

  it("saves the sanitised rows, caches them and closes the draft", async () => {
    const next = settings([{ eventName: "mint" }]);
    save.mockResolvedValue(next);
    const { result } = setup();
    await loaded(result);
    act(() => result.current.addRow());
    act(() => result.current.updateRow("new-0", { eventName: " mint " }));
    act(() => result.current.removeRow("saved-0"));
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Revenue events saved")
    );
    expect(save.mock.calls[0][0].revenueEvents).toEqual([
      { eventName: "mint" },
    ]);
    expect(save.mock.calls[0][1]).toBe("org-1");
    await waitFor(() => expect(result.current.isDirty).toBe(false));
    expect(result.current.rows[0].eventName).toBe("mint");
  });

  it("refuses to save while a row has issues, toasting why", async () => {
    const { result } = setup();
    await loaded(result);
    act(() => result.current.addRow());
    act(() => result.current.updateRow("new-0", { eventName: "bad name" }));
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Fix the highlighted rows first")
    );
    expect(save).not.toHaveBeenCalled();
    expect(result.current.isDirty).toBe(true);
  });

  it("toasts the API error, or a fallback, and keeps the edits", async () => {
    const { result } = setup();
    await loaded(result);
    act(() => result.current.addRow());
    act(() => result.current.updateRow("new-0", { eventName: "mint" }));
    save.mockRejectedValueOnce(new Error("Server said no"));
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Server said no")
    );
    save.mockRejectedValueOnce("boom");
    act(() => result.current.save());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to save revenue events")
    );
    expect(result.current.isDirty).toBe(true);
    expect(result.current.rows).toHaveLength(2);
  });
});
