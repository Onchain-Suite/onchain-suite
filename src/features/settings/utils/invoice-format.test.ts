import { describe, expect, it } from "vitest";

import {
  formatInvoiceDate,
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

describe("formatInvoiceDate", () => {
  it("formats an ISO date", () => {
    expect(formatInvoiceDate("2026-12-12T12:00:00Z")).toBe("Dec 12, 2026");
  });

  it("is a dash for missing or unreadable input", () => {
    expect(formatInvoiceDate(undefined)).toBe("-");
    expect(formatInvoiceDate(null)).toBe("-");
    expect(formatInvoiceDate("")).toBe("-");
    expect(formatInvoiceDate("not a date")).toBe("-");
  });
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
  it("capitalises the first letter only", () => {
    expect(invoiceStatusLabel("paid")).toBe("Paid");
    expect(invoiceStatusLabel("past_due")).toBe("Past_due");
  });

  it("is a dash with no status", () => {
    expect(invoiceStatusLabel("")).toBe("-");
    expect(invoiceStatusLabel(null)).toBe("-");
    expect(invoiceStatusLabel(undefined)).toBe("-");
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

  it("is a dash when the relevant date is missing", () => {
    expect(invoiceRowDate(inv({ status: "paid", dueAt: "2026-02-01" }))).toBe(
      "-"
    );
    expect(invoiceRowDate(inv())).toBe("-");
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
