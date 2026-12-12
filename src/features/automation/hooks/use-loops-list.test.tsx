import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { useLoopsList } from "./use-loops-list";

vi.mock("../automation.service", () => ({
  automationService: { listAutomations: vi.fn(), searchAutomations: vi.fn() },
}));
const list = vi.mocked(automationService.listAutomations);
const search = vi.mocked(automationService.searchAutomations);

const loop = (n: number) => ({
  id: `l${n}`,
  name: `Loop ${n}`,
  status: "active",
});
const setup = (qs = "", enabled = true) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <NuqsTestingAdapter searchParams={qs} hasMemory>
        {children}
      </NuqsTestingAdapter>
    </QueryClientProvider>
  );
  return renderHook(() => useLoopsList(enabled), { wrapper });
};

beforeEach(() => {
  list.mockReset();
  search.mockReset();
});

describe("useLoopsList", () => {
  it("maps rows, skips ones without an id and reads the total", async () => {
    list.mockResolvedValue({
      items: [loop(1), { name: "No id" }],
      meta: { totalItems: 25 },
    } as never);
    const { result } = setup();
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect(result.current.total).toBe(25);
    expect(result.current.paging.hasNext).toBe(true);
    expect(result.current.nothingYet).toBe(false);
  });

  it("is nothingYet only for an empty, unfiltered first page", async () => {
    list.mockResolvedValue({ items: [], meta: { totalItems: 0 } } as never);
    const { result } = setup();
    await waitFor(() => expect(result.current.nothingYet).toBe(true));
    expect(result.current.total).toBe(0);
  });

  it("an empty filtered list is not first run", async () => {
    list.mockResolvedValue({ items: [], meta: { totalItems: 0 } } as never);
    const { result } = setup("?status=paused");
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.nothingYet).toBe(false);
  });

  it("flags an emptied later page", async () => {
    list.mockResolvedValue({ items: [], meta: { totalItems: 10 } } as never);
    const { result } = setup("?page=2");
    await waitFor(() => expect(result.current.emptyLaterPage).toBe(true));
  });

  it("surfaces a rejection as an error, never as first run", async () => {
    list.mockRejectedValue(new Error("500"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.nothingYet).toBe(false);
    expect(result.current.rows).toEqual([]);
  });

  it("uses search, not the status, when a search is in the URL", async () => {
    search.mockResolvedValue({
      items: [loop(9)],
      meta: { totalItems: 1 },
    } as never);
    const { result } = setup("?q=abc&status=paused");
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect(search).toHaveBeenCalledWith({ q: "abc", page: 1, limit: 10 });
  });

  it("stands down when disabled", () => {
    setup("", false);
    expect(list).not.toHaveBeenCalled();
  });
});
