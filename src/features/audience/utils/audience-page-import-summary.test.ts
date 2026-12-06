import { describe, expect, it } from "vitest";

import type { AudienceImportJobStatus } from "../audience.service";
import { summarizeImport } from "./audience-page-import-summary";

const job = (patch: Partial<AudienceImportJobStatus>) =>
  ({ ...patch }) as AudienceImportJobStatus;

describe("summarizeImport", () => {
  it("treats a missing state as queued", () => {
    const s = summarizeImport(job({}));
    expect(s.queued).toBe(true);
    expect(s.tone).toBe("active");
  });

  it("reports a clean completion as success", () => {
    const s = summarizeImport(
      job({ state: "completed", createdCount: 1200, updatedCount: 3 })
    );
    expect(s.tone).toBe("success");
    expect(s.doneWithNotes).toBe(false);
    expect(s.doneParts).toEqual(["1,200 imported", "3 updated", "- skipped"]);
  });

  it("warns when rows were suppressed, quarantined or lacked a wallet", () => {
    const s = summarizeImport(
      job({
        state: "completed",
        errorCount: 2,
        quarantinedCount: 5,
        verification: { bad: 4, suppressed: 1 },
      } as Partial<AudienceImportJobStatus>)
    );
    expect(s.tone).toBe("warning");
    expect(s.doneParts).toEqual(
      expect.arrayContaining([
        "2 errors",
        "4 suppressed (undeliverable)",
        "1 already suppressed",
        "5 awaiting capacity",
      ])
    );
  });

  it("fails on failed or cancelled and shows the server sentence", () => {
    const s = summarizeImport(
      job({
        state: "cancelled",
        errorSample: [{ message: "Worker lost" }],
      } as Partial<AudienceImportJobStatus>)
    );
    expect(s.failed).toBe(true);
    expect(s.tone).toBe("failed");
    expect(s.failureMessage).toBe("Worker lost");
    expect(summarizeImport(job({ state: "failed" })).failureMessage).toMatch(
      /error report/
    );
  });

  it("clamps progress", () => {
    expect(summarizeImport(job({ progress: 180 })).pct).toBe(100);
  });

  it("never reads a missing or garbage count as 0", () => {
    const s = summarizeImport(
      job({
        state: "completed",
        createdCount: "lots" as unknown as number,
        updatedCount: Number.NaN,
      })
    );
    expect(s.doneParts).toEqual(["- imported", "- updated", "- skipped"]);
  });

  it("keeps a reported 0 as 0", () => {
    const s = summarizeImport(
      job({
        state: "completed",
        createdCount: 0,
        updatedCount: 0,
        skippedCount: 0,
      })
    );
    expect(s.doneParts).toEqual(["0 imported", "0 updated", "0 skipped"]);
  });

  it("reports unknown row progress as null, not 0", () => {
    const s = summarizeImport(job({ state: "processing" }));
    expect(s.processed).toBeNull();
    expect(s.totalRows).toBeNull();
    const live = summarizeImport(
      job({ state: "processing", processedRows: 40, totalRows: 100 })
    );
    expect(live.processed).toBe(40);
    expect(live.totalRows).toBe(100);
  });

  it("does not add notes for counts the job did not report", () => {
    const s = summarizeImport(
      job({
        state: "completed",
        createdCount: 5,
        updatedCount: 0,
        skippedCount: 0,
      })
    );
    expect(s.doneWithNotes).toBe(false);
    expect(s.tone).toBe("success");
    expect(s.doneParts).toHaveLength(3);
  });
});
