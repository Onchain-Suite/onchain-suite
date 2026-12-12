import { act, renderHook } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { LOOPS_SEARCH_MAX_LENGTH } from "../constants/loops-list";
import { useLoopsParams } from "./use-loops-params";

const setup = (searchParams = "") => {
  const onUrlUpdate = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NuqsTestingAdapter
      searchParams={searchParams}
      hasMemory
      onUrlUpdate={onUrlUpdate}
    >
      {children}
    </NuqsTestingAdapter>
  );
  return { ...renderHook(() => useLoopsParams(), { wrapper }), onUrlUpdate };
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 10));
const last = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.at(-1)?.[0];

describe("useLoopsParams", () => {
  it("defaults to All, no search, page 1", () => {
    const { result } = setup();
    expect(result.current).toMatchObject({
      filter: "all",
      search: "",
      page: 1,
    });
  });

  it.each([
    ["?status=bogus", "all"],
    ["?status=", "all"],
    ["?status=ACTIVE", "all"],
    ["?status=paused", "paused"],
  ])("reads the filter from %s as %s", (qs, expected) => {
    expect(setup(qs).result.current.filter).toBe(expected);
  });

  it.each(["?page=0", "?page=-2", "?page=abc", "?page=1.5", "?page="])(
    "falls back to page 1 for %s",
    (qs) => {
      expect(setup(qs).result.current.page).toBe(1);
    }
  );

  it("reads a valid page and search", () => {
    const { result } = setup("?page=4&q=hello");
    expect(result.current.page).toBe(4);
    expect(result.current.search).toBe("hello");
  });

  it("cuts an oversized search", () => {
    const { result } = setup(`?q=${"a".repeat(LOOPS_SEARCH_MAX_LENGTH + 50)}`);
    expect(result.current.search).toHaveLength(LOOPS_SEARCH_MAX_LENGTH);
  });

  it("changing the filter replaces history and resets the page", async () => {
    const { result, onUrlUpdate } = setup("?page=3");
    await act(async () => {
      result.current.setFilter("draft");
      await flush();
    });
    expect(last(onUrlUpdate).queryString).toBe("?status=draft");
    expect(last(onUrlUpdate).options.history).toBe("replace");
    expect(result.current.page).toBe(1);
  });

  it("changing the search replaces history, resets the page, and clears when empty", async () => {
    const { result, onUrlUpdate } = setup("?page=3&q=old");
    await act(async () => {
      result.current.setSearch("new");
      await flush();
    });
    expect(last(onUrlUpdate).queryString).toBe("?q=new");
    expect(last(onUrlUpdate).options.history).toBe("replace");
    await act(async () => {
      result.current.setSearch("");
      await flush();
    });
    expect(last(onUrlUpdate).queryString).toBe("");
  });

  it("changing the page pushes history", async () => {
    const { result, onUrlUpdate } = setup();
    await act(async () => {
      result.current.setPage(2);
      await flush();
    });
    expect(last(onUrlUpdate).queryString).toBe("?page=2");
    expect(last(onUrlUpdate).options.history).toBe("push");
  });
});
