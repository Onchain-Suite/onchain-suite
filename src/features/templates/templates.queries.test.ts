import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { templatesKeys, templatesQueries } from "./templates.queries";

const { list } = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("./templates.service", () => ({ templatesService: { list } }));

const filters = {
  orgId: "o1",
  tab: "saved",
  search: " hi ",
  sortMode: "recent",
  channelFilter: "email",
} as const;

describe("templates keys", () => {
  it("match the literals they replaced", () => {
    expect(templatesKeys.all).toEqual(["templates"]);
    expect(templatesKeys.selectorList(filters)).toEqual([
      "templates",
      "list",
      "o1",
      "saved",
      " hi ",
      "recent",
      "email",
    ]);
    expect(templatesKeys.summaryList("o1")).toEqual([
      "templates",
      "list",
      "campaign-summary",
      "o1",
    ]);
  });

  it("the invalidation prefix covers every list key", () => {
    for (const key of [
      templatesKeys.selectorList(filters),
      templatesKeys.summaryList(null),
    ]) {
      expect(key[0]).toBe(templatesKeys.all[0]);
    }
  });

  it("options keys equal the factory keys", () => {
    expect(templatesQueries.selectorList(filters, 50).queryKey).toEqual(
      templatesKeys.selectorList(filters)
    );
    expect(templatesQueries.summaryList("o1").queryKey).toEqual(
      templatesKeys.summaryList("o1")
    );
  });
});

describe("templates queryFns", () => {
  it("selectorList trims the search, maps the saved folder and org", async () => {
    list.mockResolvedValueOnce([{ id: "t" }]);
    const client = new QueryClient();
    await expect(
      client.fetchQuery(templatesQueries.selectorList(filters, 50))
    ).resolves.toEqual([{ id: "t" }]);
    expect(list).toHaveBeenLastCalledWith(
      {
        search: "hi",
        sort: "recent",
        folder: "saved",
        channel: "email",
        limit: 50,
      },
      "o1"
    );
  });

  it("selectorList omits search and folder for the library tab with no org", async () => {
    list.mockResolvedValueOnce([]);
    await new QueryClient().fetchQuery(
      templatesQueries.selectorList(
        { ...filters, tab: "library", search: "  ", orgId: null },
        10
      )
    );
    expect(list).toHaveBeenLastCalledWith(
      { sort: "recent", folder: undefined, channel: "email", limit: 10 },
      undefined
    );
  });

  it("summaryList passes the org and propagates a rejection", async () => {
    list.mockResolvedValueOnce([]);
    await new QueryClient().fetchQuery(templatesQueries.summaryList("o1"));
    expect(list).toHaveBeenLastCalledWith({}, "o1");
    list.mockRejectedValueOnce(new Error("down"));
    await expect(
      new QueryClient().fetchQuery(templatesQueries.summaryList("o1"))
    ).rejects.toThrow("down");
  });
});
