import { formatCount } from "@/utils/number-format";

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
  /** Unknown (missing or not a number) is `null`, never 0. */
  processed: number | null;
  totalRows: number | null;
  doneParts: string[];
  failureMessage: string;
}

/** A count the job reported, or `null` when it is missing or not a number. */
const count = (v: unknown): number | null => finiteNumber(v) ?? null;
/** For "show this note only when there is something to note" checks. */
const atLeast = (v: number | null) => v ?? 0;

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
  const quarantined = atLeast(count(status.quarantinedCount));
  const errorCount = atLeast(count(status.errorCount));
  // `bad` = newly suppressed this import; `suppressed` = already on the list.
  const suppressedBad = atLeast(count(status.verification?.bad));
  const alreadySuppressed = atLeast(count(status.verification?.suppressed));

  // The headline counts always show; one the job didn't report reads "-",
  // never "0 imported".
  const doneParts = [
    `${formatCount(status.createdCount)} imported`,
    `${formatCount(status.updatedCount)} updated`,
    `${formatCount(status.skippedCount)} skipped`,
  ];
  if (errorCount > 0) doneParts.push(`${formatCount(errorCount)} errors`);
  if (suppressedBad > 0) {
    doneParts.push(`${formatCount(suppressedBad)} suppressed (undeliverable)`);
  }
  if (alreadySuppressed > 0) {
    doneParts.push(`${formatCount(alreadySuppressed)} already suppressed`);
  }
  if (warningCount > 0) {
    doneParts.push(`${formatCount(warningCount)} without a wallet`);
  }
  if (quarantined > 0) {
    doneParts.push(`${formatCount(quarantined)} awaiting capacity`);
  }

  const doneWithNotes =
    done &&
    (warningCount > 0 ||
      quarantined > 0 ||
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
