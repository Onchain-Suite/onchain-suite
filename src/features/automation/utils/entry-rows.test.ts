import { describe, expect, it } from "vitest";

import {
  EMPTY_FACETS,
  formatFacetCount,
  readEntryFacets,
  readEntryPage,
  readEntryRow,
  windowEmailKinds,
} from "./entry-rows";

const DASH = "—";

describe("readEntryFacets", () => {
  it("reads a full payload", () => {
    const facets = readEntryFacets({
      emailKinds: {
        company: 4,
        personal: 10,
        disposable: 1,
        wallet_placeholder: 3,
        invalid: 0,
        unknown: 2,
      },
      events: [
        { name: "purchase", contacts: 7 },
        { name: "signup", contacts: 2 },
      ],
      window: { from: null, to: null },
    });
    expect(facets.emailKindsComplete).toBe(true);
    expect(facets.emailKinds.company).toBe(4);
    expect(facets.events).toEqual([
      { name: "purchase", contacts: 7 },
      { name: "signup", contacts: 2 },
    ]);
  });

  it("reads a missing payload (older backend, 404) as unknown and empty", () => {
    for (const payload of [undefined, null, "oops", 42, []]) {
      expect(readEntryFacets(payload)).toEqual(EMPTY_FACETS);
    }
    expect(formatFacetCount(EMPTY_FACETS.emailKinds.company)).toBe(DASH);
  });

  it("keeps good counts when one is malformed", () => {
    const facets = readEntryFacets({
      emailKinds: { company: 4, personal: "ten", disposable: -1 },
      events: "nope",
    });
    expect(facets.emailKinds.company).toBe(4);
    expect(formatFacetCount(facets.emailKinds.personal)).toBe(DASH);
    expect(formatFacetCount(facets.emailKinds.disposable)).toBe(DASH);
    expect(formatFacetCount(facets.emailKinds.unknown)).toBe(DASH);
    expect(facets.emailKindsComplete).toBe(false);
    expect(facets.events).toEqual([]);
  });

  it("drops unnamed, uncounted and duplicate events", () => {
    const facets = readEntryFacets({
      events: [
        { name: "a", contacts: 1 },
        { name: "", contacts: 1 },
        { name: "b" },
        { name: "c", contacts: 1.5 },
        null,
        { name: "a", contacts: 9 },
      ],
    });
    expect(facets.events).toEqual([{ name: "a", contacts: 1 }]);
  });

  it("formats a real zero as 0, not a dash", () => {
    expect(formatFacetCount(0)).toBe("0");
  });
});

describe("readEntryRow / readEntryPage", () => {
  it("reads a new-backend item", () => {
    const row = readEntryRow({
      id: "e1",
      wallet: "0xabc",
      email: "a@b.co",
      timestamp: "2026-12-03T10:00:00.000Z",
      enrolledAt: "2026-12-03T10:00:00.000Z",
      outcome: "completed",
      revenue: null,
      path: "A",
      contactId: "c1",
      emailKind: "company",
      matchedEvent: { name: "purchase", occurredAt: "2026-12-04T09:00:00Z" },
    });
    expect(row).toMatchObject({
      id: "e1",
      enrolledAt: "2026-12-03T10:00:00.000Z",
      emailKind: "company",
      revenue: null,
      matchedEvent: { name: "purchase", occurredAt: "2026-12-04T09:00:00Z" },
      enrolments: null,
    });
  });

  it("reads an old-backend item: timestamp only, no new fields", () => {
    const row = readEntryRow({
      id: "e2",
      wallet: "0xdef",
      email: null,
      timestamp: "2026-12-01T00:00:00.000Z",
      outcome: "active",
      revenue: 0,
      path: "-",
    });
    expect(row).toMatchObject({
      enrolledAt: "2026-12-01T00:00:00.000Z",
      email: "-",
      emailKind: null,
      matchedEvent: null,
      firstEnrolledAt: null,
      revenue: 0,
    });
  });

  it("reads an explicit null kind as unknown, a missing one as not sent", () => {
    expect(readEntryRow({ id: "n", emailKind: null })?.emailKind).toBe(
      "unknown"
    );
    expect(readEntryRow({ id: "m" })?.emailKind).toBeNull();
  });

  it("rejects bad dates and kinds rather than rendering them", () => {
    const row = readEntryRow({
      id: "e3",
      enrolledAt: "not a date",
      emailKind: "corporate",
      matchedEvent: { name: "" },
      enrolments: -2,
    });
    expect(row?.enrolledAt).toBeNull();
    expect(row?.emailKind).toBeNull();
    expect(row?.matchedEvent).toBeNull();
    expect(row?.enrolments).toBeNull();
  });

  it("reads meta and whether the backend applied the filters", () => {
    const page = readEntryPage({
      items: [{ id: "a" }, "junk"],
      meta: {
        page: 2,
        limit: 25,
        totalItems: 30,
        totalPages: 2,
        groupBy: "contact",
        filters: {},
      },
    });
    expect(page.rows.map((r) => r.id)).toEqual(["a"]);
    expect(page.page).toBe(2);
    expect(page.totalPages).toBe(2);
    expect(page.filtersApplied).toBe(true);
    expect(page.groupedBy).toBe("contact");

    const old = readEntryPage({ items: [], meta: { page: 1 } });
    expect(old.filtersApplied).toBe(false);
    expect(old.groupedBy).toBeNull();
    expect(readEntryPage(undefined).rows).toEqual([]);
  });
});

describe("windowEmailKinds", () => {
  const allTime = {
    company: 1,
    personal: 1,
    disposable: 0,
    wallet_placeholder: 0,
    invalid: 0,
    unknown: 0,
    total: 2,
  };
  const noWindow = { from: null, to: null };
  const win = {
    from: "2026-12-03T00:00:00.000Z",
    to: "2026-12-06T00:00:00.000Z",
  };

  it("shows all-time counts without a window", () => {
    expect(windowEmailKinds(noWindow, EMPTY_FACETS, allTime).kinds).toBe(
      allTime
    );
  });

  it("uses the facet counts inside a window", () => {
    const facets = readEntryFacets({
      emailKinds: {
        company: 5,
        personal: 2,
        disposable: 0,
        wallet_placeholder: 1,
        invalid: 0,
        unknown: 0,
      },
    });
    const view = windowEmailKinds(win, facets, allTime);
    expect(view.kinds).toEqual({
      company: 5,
      personal: 2,
      disposable: 0,
      wallet_placeholder: 1,
      invalid: 0,
      unknown: 0,
      total: 8,
    });
    expect(view.scope).toMatch(/enrolled/);
  });

  it("says so when the window cannot be applied", () => {
    const view = windowEmailKinds(win, EMPTY_FACETS, allTime);
    expect(view.kinds).toBe(allTime);
    expect(view.scope).toMatch(/All time/);
  });
});
