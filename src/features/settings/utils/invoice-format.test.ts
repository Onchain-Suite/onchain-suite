import { describe, expect, it } from "vitest";

import {
  invoiceKey,
  invoiceRowDate,
  invoiceStatusLabel,
  invoiceStatusTone,
  toInvoiceArray,
} from "./invoice-format";
import type { CustomerInvoice } from "@/billing/contracts";

const inv = (over: Partial<CustomerInvoice> = {}): CustomerInvoice => ({
  id: "i1",
  number: "INV-1",
  description: "",
  amountUsd: 0,
  status: "open",
  ...over,
});

describe("invoiceStatusTone", () => {
  it("maps known statuses, ignoring case", () => {
    expect(invoiceStatusTone("Paid")).toBe("success");
    expect(invoiceStatusTone("open")).toBe("pending");
    expect(invoiceStatusTone("DUE")).toBe("pending");
    for (const s of ["overdue", "uncollectible", "void", "failed"]) {
      expect(invoiceStatusTone(s)).toBe("danger");
    }
  });

  it("is neutral for anything else, including empty", () => {
    expect(invoiceStatusTone("")).toBe("neutral");
    expect(invoiceStatusTone("refunded")).toBe("neutral");
  });
});

describe("invoiceStatusLabel", () => {
  it("sentence-cases the status, with spaces for underscores", () => {
    expect(invoiceStatusLabel("paid")).toBe("Paid");
    expect(invoiceStatusLabel("past_due")).toBe("Past due");
  });

  it("is unknown (null) with no status", () => {
    expect(invoiceStatusLabel("")).toBeNull();
    expect(invoiceStatusLabel("  ")).toBeNull();
    expect(invoiceStatusLabel(null)).toBeNull();
    expect(invoiceStatusLabel(undefined)).toBeNull();
  });
});

describe("invoiceRowDate", () => {
  it("shows the paid date of a paid invoice", () => {
    const row = inv({
      status: "paid",
      paidAt: "2026-01-05T12:00:00Z",
      dueAt: "2026-02-01T12:00:00Z",
    });
    expect(invoiceRowDate(row)).toBe("Jan 5, 2026");
  });

  it("shows the due date of an unpaid one", () => {
    const row = inv({ dueAt: "2026-02-01T12:00:00Z", paidAt: "2026-01-05" });
    expect(invoiceRowDate(row)).toBe("Feb 1, 2026");
  });

  it("is unknown (null) when the relevant date is missing or unreadable", () => {
    expect(
      invoiceRowDate(inv({ status: "paid", dueAt: "2026-02-01" }))
    ).toBeNull();
    expect(invoiceRowDate(inv())).toBeNull();
    expect(invoiceRowDate(inv({ dueAt: "not a date" }))).toBeNull();
    expect(invoiceRowDate(inv({ dueAt: "" }))).toBeNull();
  });
});

describe("toInvoiceArray", () => {
  const rows = [inv()];

  it("accepts an array, an items envelope and a data envelope", () => {
    expect(toInvoiceArray(rows)).toBe(rows);
    expect(toInvoiceArray({ items: rows })).toBe(rows);
    expect(toInvoiceArray({ data: rows })).toBe(rows);
  });

  it("prefers items over data", () => {
    const other = [inv({ id: "i2" })];
    expect(toInvoiceArray({ items: rows, data: other })).toBe(rows);
  });

  it("is empty for anything malformed", () => {
    for (const bad of [
      undefined,
      null,
      0,
      "x",
      {},
      { items: "x" },
      { data: 1 },
    ]) {
      expect(toInvoiceArray(bad)).toEqual([]);
    }
  });
});

describe("invoiceKey", () => {
  it("uses the id, then the number, then the position", () => {
    expect(invoiceKey(inv(), 3)).toBe("i1");
    expect(invoiceKey(inv({ id: "" }), 3)).toBe("INV-1");
    expect(invoiceKey(inv({ id: "", number: "" }), 3)).toBe("invoice-3");
  });
});
