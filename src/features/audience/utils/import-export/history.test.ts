import { describe, expect, it } from "vitest";

import {
  causeHttpStatus,
  describeImportHistoryItem,
  importHistorySignature,
  mergeImportJobStatus,
  parseStoredHistory,
  pendingImportKey,
} from "./history";
import type { ImportHistoryItem } from "@/audience/types/import-export";

const row = (over: Partial<ImportHistoryItem> = {}): ImportHistoryItem => ({
  jobId: "j1",
  fileName: "a.csv",
  format: "csv",
  createdAt: "2026-01-01T00:00:00Z",
  status: "queued",
  ...over,
});

describe("parseStoredHistory", () => {
  it("returns [] for null, junk and non-arrays", () => {
    expect(parseStoredHistory(null)).toEqual([]);
    expect(parseStoredHistory("{not json")).toEqual([]);
    expect(parseStoredHistory('{"a":1}')).toEqual([]);
  });

  it("keeps objects only and caps at 50", () => {
    const raw = JSON.stringify([
      1,
      null,
      ...Array.from({ length: 60 }, () => ({ jobId: "x" })),
    ]);
    expect(parseStoredHistory(raw)).toHaveLength(50);
  });
});

describe("pendingImportKey", () => {
  it("joins queued and processing ids only", () => {
    expect(
      pendingImportKey([
        row({ jobId: "a", status: "queued" }),
        row({ jobId: "b", status: "completed" }),
        row({ jobId: "c", status: "processing" }),
      ])
    ).toBe("a,c");
  });
});

describe("mergeImportJobStatus", () => {
  it("overlays new values and keeps old ones when absent", () => {
    const merged = mergeImportJobStatus(row({ processedRows: 5 }), {
      state: "processing",
      createdCount: 3,
    } as never);
    expect(merged.status).toBe("processing");
    expect(merged.processedRows).toBe(5);
    expect(merged.createdCount).toBe(3);
    expect(importHistorySignature(merged)).not.toBe(
      importHistorySignature(row())
    );
  });
});

describe("causeHttpStatus", () => {
  it("reads the nested status", () => {
    expect(causeHttpStatus({ cause: { response: { status: 404 } } })).toBe(404);
    expect(causeHttpStatus(new Error("x"))).toBeUndefined();
  });
});

describe("describeImportHistoryItem", () => {
  it("flags a completed import with warnings", () => {
    const v = describeImportHistoryItem(
      row({ status: "completed", warningCount: 2 })
    );
    expect(v.badge.label).toBe("Completed with warnings");
    expect(v.notes).toEqual(["2 without a wallet"]);
    expect(v.hasNotes).toBe(true);
  });

  it("labels states", () => {
    expect(
      describeImportHistoryItem(row({ status: "cancelled" })).badge.label
    ).toBe("Cancelled");
    expect(
      describeImportHistoryItem(row({ status: "expired" })).badge.label
    ).toBe("No longer available");
    expect(
      describeImportHistoryItem(row({ status: "processing" })).badge.label
    ).toBe("Processing");
  });
});
