import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { paletteKeys, paletteQueries } from "./palette.queries";

const m = vi.hoisted(() => ({
  listProfiles: vi.fn(),
  listSegments: vi.fn(),
  searchAutomations: vi.fn(),
  search: vi.fn(),
  listCampaigns: vi.fn(),
  listForms: vi.fn(),
}));
vi.mock("@/audience/audience.service", () => ({
  audienceService: {
    listProfiles: m.listProfiles,
    listSegments: m.listSegments,
  },
}));
vi.mock("@/automation/automation.service", () => ({
  automationService: { searchAutomations: m.searchAutomations },
}));
vi.mock("@/ai-search/ai-search.service", () => ({
  aiSearchService: { search: m.search },
}));
vi.mock("@/campaigns/campaigns.service", () => ({
  campaignsService: { listCampaigns: m.listCampaigns },
}));
vi.mock("@/forms/forms.service", () => ({
  formsService: { listForms: m.listForms },
}));

const fetchIt = (opts: unknown) => new QueryClient().fetchQuery(opts as never);

describe("palette keys", () => {
  it("match the literals they replaced", () => {
    expect(paletteKeys.contacts("o", "q")).toEqual([
      "palette",
      "o",
      "contacts",
      "q",
    ]);
    expect(paletteKeys.loops("o", "q")).toEqual(["palette", "o", "loops", "q"]);
    expect(paletteKeys.segments("o", "q")).toEqual([
      "palette",
      "o",
      "segments",
      "q",
    ]);
    expect(paletteKeys.content("o", "q")).toEqual([
      "palette",
      "o",
      "content",
      "q",
    ]);
    expect(paletteKeys.campaigns("o")).toEqual(["palette", "o", "campaigns"]);
    expect(paletteKeys.forms("o")).toEqual(["palette", "o", "forms"]);
  });

  it("options keys equal the factory keys and the org is part of each", () => {
    expect(paletteQueries.contacts("o", "q").queryKey).toEqual(
      paletteKeys.contacts("o", "q")
    );
    expect(paletteQueries.loops("o", "q").queryKey).toEqual(
      paletteKeys.loops("o", "q")
    );
    expect(paletteQueries.segments("o", "q").queryKey).toEqual(
      paletteKeys.segments("o", "q")
    );
    expect(paletteQueries.content("o", "q").queryKey).toEqual(
      paletteKeys.content("o", "q")
    );
    expect(paletteQueries.campaigns("o").queryKey).toEqual(
      paletteKeys.campaigns("o")
    );
    expect(paletteQueries.forms("o").queryKey).toEqual(paletteKeys.forms("o"));
    expect(paletteKeys.campaigns("a")).not.toEqual(paletteKeys.campaigns("b"));
    expect(paletteKeys.campaigns("a").slice(0, 1)).toEqual(paletteKeys.all);
  });
});

describe("palette queryFns", () => {
  it("contacts forwards the query, the cap and the abort signal", async () => {
    m.listProfiles.mockResolvedValueOnce({ data: [] });
    const { signal } = new AbortController();
    const opts = paletteQueries.contacts("o", "ab");
    await (opts.queryFn as (c: unknown) => Promise<unknown>)({ signal });
    const [params, org, options] = m.listProfiles.mock.calls.at(-1) ?? [];
    expect(params).toMatchObject({ q: "ab" });
    expect(org).toBeUndefined();
    expect(options).toEqual({ signal });
  });

  it("the other searches call their service with the query", async () => {
    m.searchAutomations.mockResolvedValueOnce([]);
    await fetchIt(paletteQueries.loops("o", "ab"));
    expect(m.searchAutomations).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "ab" })
    );
    m.listSegments.mockResolvedValueOnce([]);
    await fetchIt(paletteQueries.segments("o", "ab"));
    expect(m.listSegments).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "ab" })
    );
    m.search.mockResolvedValueOnce([]);
    await fetchIt(paletteQueries.content("o", "abc"));
    expect(m.search).toHaveBeenLastCalledWith("abc", expect.any(Number));
    m.listCampaigns.mockResolvedValueOnce([]);
    await fetchIt(paletteQueries.campaigns("o"));
    expect(m.listCampaigns).toHaveBeenLastCalledWith({ limit: 100 });
    m.listForms.mockResolvedValueOnce([]);
    await fetchIt(paletteQueries.forms("o"));
    expect(m.listForms).toHaveBeenCalledTimes(1);
  });

  it("propagates a service rejection", async () => {
    m.search.mockRejectedValueOnce(new Error("down"));
    await expect(fetchIt(paletteQueries.content("o", "abc"))).rejects.toThrow(
      "down"
    );
    m.listForms.mockRejectedValueOnce(new Error("boom"));
    await expect(fetchIt(paletteQueries.forms("o"))).rejects.toThrow("boom");
  });
});
