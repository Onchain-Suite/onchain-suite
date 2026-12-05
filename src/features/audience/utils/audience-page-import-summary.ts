import type { AudienceImportJobStatus } from "../audience.service";
import { finiteNumber, progressPercent } from "./audience-page-totals";

export type ImportBannerTone = "failed" | "warning" | "success" | "active";

export interface ImportSummary {
  done: boolean;
  failed: boolean;
  queued: boolean;
  doneWithNotes: boolean;
  tone: ImportBannerTone;
  pct: number;
  processed: number;
  totalRows: number;
  doneParts: string[];
  failureMessage: string;
}

const count = (v: unknown) => Number(v ?? 0);

/**
 * Everything the import banner shows, from the job status. The counts keep it
 * honest: warnings (rows without a usable wallet), quarantined rows (held over
 * the plan cap) and suppressed rows are not errors, but a job that has them
 * landed unclean, so the banner never reads as a clean success when nobody
 * imported is actually reachable.
 */
export function summarizeImport(
  status: AudienceImportJobStatus
): ImportSummary {
  const state = String(status.state ?? "queued");
  const done = state === "completed";
  const failed = state === "failed" || state === "cancelled";
  const warningCount = status.warnings?.length ?? 0;
  const quarantined = finiteNumber(status.quarantinedCount) ?? null;
  const errorCount = count(status.errorCount);
  // `bad` = newly suppressed this import; `suppressed` = already on the list.
  const suppressedBad = count(status.verification?.bad);
  const alreadySuppressed = count(status.verification?.suppressed);

  const doneParts = [
    `${count(status.createdCount).toLocaleString()} imported`,
    `${count(status.updatedCount).toLocaleString()} updated`,
    `${count(status.skippedCount).toLocaleString()} skipped`,
  ];
  if (errorCount > 0) doneParts.push(`${errorCount.toLocaleString()} errors`);
  if (suppressedBad > 0) {
    doneParts.push(
      `${suppressedBad.toLocaleString()} suppressed (undeliverable)`
    );
  }
  if (alreadySuppressed > 0) {
    doneParts.push(`${alreadySuppressed.toLocaleString()} already suppressed`);
  }
  if (warningCount > 0) {
    doneParts.push(`${warningCount.toLocaleString()} without a wallet`);
  }
  if (quarantined && quarantined > 0) {
    doneParts.push(`${quarantined.toLocaleString()} awaiting capacity`);
  }

  const doneWithNotes =
    done &&
    (warningCount > 0 ||
      (quarantined ?? 0) > 0 ||
      suppressedBad > 0 ||
      alreadySuppressed > 0);

  let tone: ImportBannerTone = "active";
  if (failed) tone = "failed";
  else if (doneWithNotes) tone = "warning";
  else if (done) tone = "success";

  return {
    done,
    failed,
    queued: state === "queued",
    doneWithNotes,
    tone,
    pct: progressPercent(status.progress),
    processed: count(status.processedRows),
    totalRows: count(status.totalRows),
    doneParts,
    // ORPHANED and other terminal failures carry a customer-facing sentence in
    // errorSample[0].message - render it verbatim.
    failureMessage:
      status.errorSample?.[0]?.message ??
      "Some rows couldn't be imported. Open Import to download the error report.",
  };
}
