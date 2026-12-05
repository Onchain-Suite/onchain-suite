import { describe, expect, it } from "vitest";

import {
  formatFirstDate,
  formatMoney,
  formatRate,
  formatRecipients,
} from "./report-detail-format";

describe("report detail tiles", () => {
  it("shows a missing field as '-', not 0", () => {
    expect(formatRate(undefined)).toBe("-");
    expect(formatRecipients(undefined, null)).toBe("-");
    expect(formatMoney(undefined)).toBe("-");
  });

  it("keeps one decimal on rates from either scale", () => {
    expect(formatRate(0.2346)).toBe("23.5%");
    expect(formatRate(23.46)).toBe("23.5%");
    expect(formatRate(0)).toBe("0.0%");
  });

  it("shows money to the cent", () => {
    expect(formatMoney(1234.5)).toBe("$1,234.50");
    expect(formatMoney("1234.5")).toBe("$1,234.50");
  });

  it("falls back to the next date when the first is missing", () => {
    const created = "2026-11-02T10:00:00.000Z";
    expect(formatFirstDate(undefined, "", created)).toBe(
      new Date(created).toLocaleDateString()
    );
    expect(formatFirstDate(undefined, null)).toBe("-");
  });

  it("formats recipient counts with separators", () => {
    expect(formatRecipients(null, 12345)).toBe("12,345");
  });
});
