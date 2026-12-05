import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSqlRun } from "./use-sql-run";

const mocks = vi.hoisted(() => ({
  intelligenceService: {
    validateQuery: vi.fn(),
    runQuery: vi.fn(),
    getQueryStatus: vi.fn(),
    getQueryResults: vi.fn(),
    getQuerySummary: vi.fn(),
    trackQuerySuggestion: vi.fn(),
  },
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("@/features/intelligence/intelligence.service", () => ({
  intelligenceService: mocks.intelligenceService,
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      })
    }
  >
    {children}
  </QueryClientProvider>
);

const setup = (initialSql = "SELECT 1") =>
  renderHook(() => useSqlRun({ initialSql, activeSurface: "sql" }), {
    wrapper,
  });

describe("useSqlRun", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.intelligenceService.getQuerySummary.mockResolvedValue({});
    mocks.intelligenceService.trackQuerySuggestion.mockResolvedValue({});
  });

  it("runs a query, polls status, then loads the first page of results", async () => {
    mocks.intelligenceService.runQuery.mockResolvedValue({
      queryId: "q1",
      status: "running",
      columns: [{ name: "wallet" }],
    });
    mocks.intelligenceService.getQueryStatus.mockResolvedValue({
      queryId: "q1",
      status: "completed",
    });
    mocks.intelligenceService.getQueryResults.mockResolvedValue({
      rows: [{ wallet: "0xabc" }, { wallet: "0xdef" }],
      total: 120,
    });
    const { result } = setup("-- note\nSELECT wallet FROM t");

    act(() => result.current.runMutation.mutate());

    await waitFor(() => expect(result.current.rows).toHaveLength(2));
    // Leading comments are stripped before the backend sees the SQL.
    expect(mocks.intelligenceService.runQuery).toHaveBeenCalledWith({
      query: "SELECT wallet FROM t",
    });
    expect(result.current.queryId).toBe("q1");
    expect(result.current.hasRunQuery).toBe(true);
    expect(result.current.status).toBe("completed");
    expect(result.current.sqlStatusSettled).toBe(true);
    expect(result.current.totalRows).toBe(120);
    expect(result.current.pageCount).toBe(3);
    expect(mocks.intelligenceService.getQueryResults).toHaveBeenCalledWith(
      "q1",
      { page: 1, limit: 50 }
    );
  });

  it("surfaces a rejected run on the SQL surface", async () => {
    mocks.intelligenceService.runQuery.mockRejectedValue(
      new Error("Only SELECT queries are allowed")
    );
    const { result } = setup();

    act(() => result.current.runMutation.mutate());

    await waitFor(() =>
      expect(result.current.sqlRunError).toBe("Only SELECT queries are allowed")
    );
    expect(mocks.toast.error).toHaveBeenCalledWith(
      "Only SELECT queries are allowed"
    );
  });

  it("explains an invalid validate response inline", async () => {
    mocks.intelligenceService.validateQuery.mockResolvedValue({
      valid: false,
      suggestions: ["Add a LIMIT"],
    });
    const { result } = setup();

    act(() => result.current.validateMutation.mutate());

    await waitFor(() =>
      expect(result.current.validationIssue).toBe("Add a LIMIT")
    );
  });

  it("openQueryResult points the view at an agent answer and loadSqlIntoEditor resets it", async () => {
    mocks.intelligenceService.getQueryStatus.mockResolvedValue({
      queryId: "q9",
      status: "running",
    });
    const { result } = setup();
    const { openQueryResult, loadSqlIntoEditor } = result.current;

    act(() => openQueryResult("q9"));
    expect(result.current.queryId).toBe("q9");
    expect(result.current.hasRunQuery).toBe(true);

    act(() => result.current.loadSqlIntoEditor("SELECT 2"));
    expect(result.current.sqlQuery).toBe("SELECT 2");
    expect(result.current.queryId).toBeNull();
    expect(result.current.hasRunQuery).toBe(false);
    expect(result.current.openQueryResult).toBe(openQueryResult);
    expect(result.current.loadSqlIntoEditor).toBe(loadSqlIntoEditor);
  });
});
