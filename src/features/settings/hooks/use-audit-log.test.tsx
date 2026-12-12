import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAuditLog } from "./use-audit-log";

const { service } = vi.hoisted(() => ({ service: { list: vi.fn() } }));
vi.mock("@/settings/audit.service", () => ({ auditService: service }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const entry = (id: string) => ({
  id,
  at: "2026-12-01T00:00:00Z",
  actorLabel: "Ada Lovelace",
  area: "settings",
  action: "changed a setting",
  target: null,
});

beforeEach(() => {
  service.list.mockReset();
});

describe("useAuditLog", () => {
  it("is loading, then lists entries and the filter areas", async () => {
    service.list.mockResolvedValue({
      items: [entry("e1"), entry("e2")],
      nextCursor: null,
      areas: ["settings", "billing"],
    });
    const { result } = renderHook(() => useAuditLog(), { wrapper });
    expect(result.current.view).toBe("loading");
    await waitFor(() => expect(result.current.view).toBe("list"));
    expect(result.current.entries.map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(result.current.areas).toEqual(["settings", "billing"]);
    expect(result.current.hasNextPage).toBe(false);
  });

  it("is empty when the workspace has no activity", async () => {
    service.list.mockResolvedValue({ items: [], nextCursor: null, areas: [] });
    const { result } = renderHook(() => useAuditLog(), { wrapper });
    await waitFor(() => expect(result.current.view).toBe("empty"));
    expect(result.current.areas).toEqual([]);
  });

  it("is an error on rejection (no retry) and retry refetches", async () => {
    service.list.mockRejectedValueOnce(new Error("403"));
    const { result } = renderHook(() => useAuditLog(), { wrapper });
    await waitFor(() => expect(result.current.view).toBe("error"));
    expect(service.list).toHaveBeenCalledTimes(1);

    service.list.mockResolvedValue({
      items: [entry("e1")],
      nextCursor: null,
      areas: [],
    });
    await act(async () => {
      await result.current.retry();
    });
    await waitFor(() => expect(result.current.view).toBe("list"));
  });

  it("filters by area and loads the next page", async () => {
    service.list.mockResolvedValue({
      items: [entry("e1")],
      nextCursor: "c2",
      areas: ["billing"],
    });
    const { result } = renderHook(() => useAuditLog(), { wrapper });
    await waitFor(() => expect(result.current.hasNextPage).toBe(true));

    service.list.mockResolvedValue({
      items: [entry("e2")],
      nextCursor: null,
      areas: [],
    });
    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() => expect(result.current.entries).toHaveLength(2));
    expect(service.list).toHaveBeenLastCalledWith({
      area: undefined,
      cursor: "c2",
    });

    act(() => result.current.setArea("billing"));
    expect(result.current.area).toBe("billing");
    await waitFor(() =>
      expect(service.list).toHaveBeenLastCalledWith({
        area: "billing",
        cursor: undefined,
      })
    );
  });
});
