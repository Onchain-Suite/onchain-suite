import { describe, expect, it } from "vitest";

import {
  buildImportResult,
  buildResultTiles,
  importFailureFromStatus,
  importHasIssues,
  importSummaryParts,
} from "./import-result";

const status = (over: Record<string, unknown> = {}) =>
  ({ state: "completed", ...over }) as never;

describe("buildImportResult", () => {
  it("derives processed from rows, then total, then created+updated+failed", () => {
    expect(
      buildImportResult(status({ processedRows: 9, totalRows: 10 })).processed
    ).toBe(9);
    expect(buildImportResult(status({ totalRows: 10 })).processed).toBe(10);
    expect(
      buildImportResult(
        status({ createdCount: 2, updatedCount: 1, errorCount: 1 })
      ).processed
    ).toBe(4);
  });

  it("keeps unknown quarantine and verification as null", () => {
    const r = buildImportResult(status());
    expect(r.quarantined).toBeNull();
    expect(r.verified).toBeNull();
    expect(r.capReached).toBe(false);
  });

  it("reads nested warnings", () => {
    const r = buildImportResult(
      status({ result: { warnings: [{ code: "w" }] } })
    );
    expect(r.warnings).toHaveLength(1);
  });
});

describe("importSummaryParts", () => {
  it("lists only the non-zero optional parts", () => {
    const r = buildImportResult(
      status({
        createdCount: 1000,
        updatedCount: 2,
        errorCount: 3,
        quarantinedCount: 4,
        verification: { bad: 5 },
      })
    );
    expect(importSummaryParts(r)).toEqual([
      "1,005 processed",
      "1,000 created",
      "2 updated",
      "3 errors",
      "4 awaiting capacity",
      "5 bad emails suppressed",
    ]);
  });
});

describe("importFailureFromStatus", () => {
  it("uses the backend sentence or a fallback", () => {
    expect(
      importFailureFromStatus(
        status({ errorSample: [{ message: "m", code: "c" }] })
      )
    ).toEqual({ message: "m", code: "c" });
    expect(importFailureFromStatus(status()).message).toMatch(
      /could not be completed/
    );
  });
});

describe("tiles and issues", () => {
  it("shows a zero quarantine tile as muted and flags no issue", () => {
    const r = buildImportResult(
      status({ createdCount: 1, quarantinedCount: 0 })
    );
    expect(buildResultTiles(r)).toEqual([
      { label: "Imported", value: 1, tone: "default" },
      { label: "Awaiting capacity", value: 0, tone: "muted" },
    ]);
    expect(importHasIssues(r)).toBe(false);
  });

  it("flags errors", () => {
    expect(importHasIssues(buildImportResult(status({ errorCount: 1 })))).toBe(
      true
    );
  });
});

describe("unknown counts (CLAUDE.md directive 6)", () => {
  it("keeps counts the job did not report as null, never 0", () => {
    const r = buildImportResult(status());
    expect(r.created).toBeNull();
    expect(r.updated).toBeNull();
    expect(r.failed).toBeNull();
    expect(r.processed).toBeNull();
  });

  it("renders unknown counts as a dash in the summary", () => {
    const parts = importSummaryParts(buildImportResult(status()));
    expect(parts[0]).toMatch(/^- processed$/);
    expect(parts.join(" ")).not.toMatch(/\b0 created\b/);
  });

  it("still sums processed when every part is known", () => {
    expect(
      buildImportResult(
        status({ createdCount: 0, updatedCount: 0, errorCount: 0 })
      ).processed
    ).toBe(0);
  });
});
