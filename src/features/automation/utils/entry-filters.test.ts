import { describe, expect, it } from "vitest";

import {
  clearEntryFilters,
  EMPTY_ENTRY_FILTERS,
  type EntryFilters,
  hasActiveEntryFilters,
  hasEntryFilterParams,
  readEntryFilters,
  toEntryListQuery,
  toggleEmailKind,
  writeEntryFilters,
} from "./entry-filters";

const full: EntryFilters = {
  emailKinds: ["company", "disposable"],
  event: "purchase_completed",
  eventScope: "any",
  from: "2026-12-03T00:00:00.000Z",
  to: "2026-12-06T00:00:00.000Z",
  groupBy: "contact",
};

describe("entry filters <-> URL", () => {
  it("round-trips every field", () => {
    const params = writeEntryFilters(full);
    expect(readEntryFilters(params)).toEqual(full);
  });

  it("round-trips the defaults to a clean URL", () => {
    const params = writeEntryFilters(EMPTY_ENTRY_FILTERS);
    expect(params.toString()).toBe("");
    expect(readEntryFilters(params)).toEqual(EMPTY_ENTRY_FILTERS);
  });

  it("writes UTC-midnight bounds as plain dates so a shared link reads well", () => {
    const params = writeEntryFilters(full);
    expect(params.get("from")).toBe("2026-12-03");
    expect(params.get("to")).toBe("2026-12-06");
    expect(params.get("emailKind")).toBe("company,disposable");
  });

  it("keeps a non-midnight bound exact", () => {
    const f = { ...EMPTY_ENTRY_FILTERS, from: "2026-12-03T10:30:00.000Z" };
    const params = writeEntryFilters(f);
    expect(params.get("from")).toBe("2026-12-03T10:30:00.000Z");
    expect(readEntryFilters(params).from).toBe(f.from);
  });

  it("leaves search params it does not own alone", () => {
    const params = writeEntryFilters(full, "tab=stats&emailKind=invalid");
    expect(params.get("tab")).toBe("stats");
    expect(params.get("emailKind")).toBe("company,disposable");
  });

  it("drops unknown kinds, bad dates and an inverted window", () => {
    const f = readEntryFilters(
      new URLSearchParams(
        "emailKind=personal,bogus,,company&from=nope&to=2026-12-01&eventScope=weird&groupBy=x"
      )
    );
    expect(f.emailKinds).toEqual(["company", "personal"]);
    expect(f.from).toBeNull();
    expect(f.to).toBe("2026-12-01T00:00:00.000Z");
    expect(f.eventScope).toBe("after_entry");
    expect(f.groupBy).toBe("entry");

    const inverted = readEntryFilters(
      new URLSearchParams("from=2026-12-05&to=2026-12-03")
    );
    expect(inverted.from).toBeNull();
    expect(inverted.to).toBeNull();
  });

  it("does not write a scope without an event", () => {
    const params = writeEntryFilters({
      ...EMPTY_ENTRY_FILTERS,
      eventScope: "any",
    });
    expect(params.has("eventScope")).toBe(false);
  });

  it("lower-cases an event and drops one the backend would 400", () => {
    expect(
      readEntryFilters(new URLSearchParams("event=Call_Booked")).event
    ).toBe("call_booked");
    expect(
      readEntryFilters(new URLSearchParams("event=has%20space")).event
    ).toBeNull();
    expect(
      readEntryFilters(new URLSearchParams(`event=${"a".repeat(65)}`)).event
    ).toBeNull();
  });

  it("reads a blank event as no event", () => {
    expect(readEntryFilters(new URLSearchParams("event=%20")).event).toBeNull();
  });
});

describe("entry filters -> API query", () => {
  it("sends only what is set", () => {
    expect(toEntryListQuery(EMPTY_ENTRY_FILTERS, 1, 25)).toEqual({
      page: 1,
      limit: 25,
    });
  });

  it("sends every contract param when set", () => {
    expect(toEntryListQuery(full, 2, 25)).toEqual({
      page: 2,
      limit: 25,
      emailKind: "company,disposable",
      event: "purchase_completed",
      eventScope: "any",
      from: full.from,
      to: full.to,
      groupBy: "contact",
    });
  });
});

describe("filter helpers", () => {
  it("treats the person toggle as a view, not a filter", () => {
    expect(
      hasActiveEntryFilters({ ...EMPTY_ENTRY_FILTERS, groupBy: "contact" })
    ).toBe(false);
    expect(hasActiveEntryFilters(full)).toBe(true);
    expect(clearEntryFilters(full)).toEqual({
      ...EMPTY_ENTRY_FILTERS,
      groupBy: "contact",
    });
  });

  it("toggles kinds in classifier order", () => {
    let f = toggleEmailKind(EMPTY_ENTRY_FILTERS, "unknown");
    f = toggleEmailKind(f, "company");
    expect(f.emailKinds).toEqual(["company", "unknown"]);
    expect(toggleEmailKind(f, "company").emailKinds).toEqual(["unknown"]);
  });

  it("spots a link that carries filters", () => {
    expect(hasEntryFilterParams(new URLSearchParams("event=x"))).toBe(true);
    expect(hasEntryFilterParams(new URLSearchParams("tab=y"))).toBe(false);
    expect(hasEntryFilterParams(null)).toBe(false);
  });
});
