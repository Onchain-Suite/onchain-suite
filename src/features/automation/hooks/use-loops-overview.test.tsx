import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { automationService } from "../automation.service";
import { useLoopsOverview } from "./use-loops-overview";

vi.mock("../automation.service", () => ({
  automationService: { listAutomations: vi.fn(), getMetrics: vi.fn() },
}));
interface ListQuery {
  status?: string;
  tab?: string;
}
const list = vi.mocked(automationService.listAutomations);
const metrics = vi.mocked(automationService.getMetrics);

const setup = (enabled = true) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useLoopsOverview(enabled), { wrapper });
};

beforeEach(() => {
  list.mockReset();
  metrics.mockReset();
});

describe("useLoopsOverview", () => {
  it("builds chips from the per-status totals, keeping a real 0", async () => {
    list.mockImplementation((async (q: ListQuery) => ({
      items: [],
      meta: { totalItems: q.tab === "drafts" ? 0 : 4 },
    })) as never);
    metrics.mockResolvedValue({ active: 2 } as never);
    const { result } = setup();
    await waitFor(() => expect(result.current.chips[3].count).toBe(0));
    expect(result.current.chips[0].count).toBe(4);
    expect(result.current.metrics).toEqual({ active: 2 });
  });

  it("leaves a count unknown when its read fails", async () => {
    list.mockImplementation((async (q: ListQuery) => {
      if (q.status === "paused") throw new Error("down");
      return { items: [], meta: { totalItems: 1 } };
    }) as never);
    metrics.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.chips[0].count).toBe(1));
    expect(result.current.chips[2].count).toBeUndefined();
    expect(result.current.metrics).toBeUndefined();
  });

  it("stands down when disabled", () => {
    const { result } = setup(false);
    expect(list).not.toHaveBeenCalled();
    expect(metrics).not.toHaveBeenCalled();
    expect(result.current.chips.every((c) => c.count === undefined)).toBe(true);
  });
});
