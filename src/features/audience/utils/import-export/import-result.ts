import { formatCount } from "@/utils/number-format";

import type {
  AudienceImportIssue,
  AudienceImportJobStatus,
} from "@/audience/audience.service";
import type {
  ImportFailure,
  ImportResultSummary,
  ResultTile,
} from "@/audience/types/import-export";

/** `a + b + ...`, or null when any part is unknown. */
export const sumKnown = (...parts: (number | null)[]): number | null =>
  parts.every((p) => p !== null)
    ? parts.reduce<number>((total, p) => total + (p ?? 0), 0)
    : null;

/** Summary of a completed job. A count the job did not report stays null. */
export function buildImportResult(
  status: AudienceImportJobStatus
): ImportResultSummary {
  const created = status.createdCount ?? null;
  const updated = status.updatedCount ?? null;
  const skipped = status.skippedCount ?? null;
  const failed = status.errorCount ?? null;
  const { verification } = status;
  // `warnings` is new; some deployments nest it inside `result`.
  const nestedWarnings = Array.isArray(status.result?.warnings)
    ? (status.result?.warnings as AudienceImportIssue[])
    : [];
  const warnings = status.warnings ?? nestedWarnings;
  // Distinguish "no quarantine field" (old job) from "0 held".
  const quarantined =
    typeof status.quarantinedCount === "number"
      ? status.quarantinedCount
      : null;
  const processed =
    status.processedRows ??
    status.totalRows ??
    sumKnown(created, updated, failed);
  return {
    processed,
    created,
    updated,
    skipped,
    failed,
    quarantined,
    warnings,
    verified: verification?.good ?? null,
    undeliverable: verification?.bad ?? null,
    alreadySuppressed: verification?.suppressed ?? null,
    deepVerified: verification?.deepVerified ?? null,
    capReached: verification?.capReached === true,
    rejectedListAvailable: verification?.rejectedListAvailable === true,
    suppressedListAvailable: verification?.suppressedListAvailable === true,
  };
}

/** Parts of the one summary toast: row totals plus verifier outcomes. */
export function importSummaryParts(r: ImportResultSummary): string[] {
  const parts = [
    `${formatCount(r.processed)} processed`,
    `${formatCount(r.created)} created`,
    `${formatCount(r.updated)} updated`,
  ];
  if ((r.skipped ?? 0) > 0) parts.push(`${formatCount(r.skipped)} skipped`);
  if ((r.failed ?? 0) > 0) parts.push(`${formatCount(r.failed)} errors`);
  if (r.warnings.length > 0)
    parts.push(`${formatCount(r.warnings.length)} imported without a wallet`);
  if (r.quarantined && r.quarantined > 0)
    parts.push(`${formatCount(r.quarantined)} awaiting capacity`);
  if (r.undeliverable)
    parts.push(`${formatCount(r.undeliverable)} bad emails suppressed`);
  if (r.alreadySuppressed)
    parts.push(`${formatCount(r.alreadySuppressed)} already suppressed`);
  return parts;
}

/** ORPHANED and other terminal failures carry a customer-facing sentence. */
export function importFailureFromStatus(
  status: AudienceImportJobStatus
): ImportFailure {
  const first = status.errorSample?.[0];
  const message =
    first?.message ??
    "The import could not be completed. Please try uploading the file again.";
  return { message, code: first?.code };
}

/** True when the finished import needs the customer's attention. */
export function importHasIssues(r: ImportResultSummary): boolean {
  return (
    (r.failed ?? 0) > 0 ||
    (r.undeliverable ?? 0) > 0 ||
    r.capReached ||
    r.warnings.length > 0 ||
    (r.quarantined ?? 0) > 0
  );
}

/** Stat tiles for the completion card, in display order. */
export function buildResultTiles(r: ImportResultSummary): ResultTile[] {
  const undeliverable = r.undeliverable ?? 0;
  const alreadySuppressed = r.alreadySuppressed ?? 0;
  const warningCount = r.warnings.length;
  const { quarantined } = r;
  const tiles: ResultTile[] = [
    { label: "Imported", value: r.created, tone: "default" },
  ];
  if ((r.updated ?? 0) > 0)
    tiles.push({ label: "Updated", value: r.updated, tone: "muted" });
  if ((r.skipped ?? 0) > 0)
    tiles.push({ label: "Skipped", value: r.skipped, tone: "muted" });
  if ((r.failed ?? 0) > 0)
    tiles.push({ label: "Errors", value: r.failed, tone: "danger" });
  // The two lines that stop this screen from lying: rows that landed
  // without a wallet (warnings) and rows held over the plan cap.
  if (warningCount > 0)
    tiles.push({
      label: "Imported without a wallet",
      value: warningCount,
      tone: "warn",
    });
  if (quarantined !== null)
    tiles.push({
      label: "Awaiting capacity",
      value: quarantined,
      tone: quarantined > 0 ? "warn" : "muted",
    });
  if (r.verified !== null)
    tiles.push({
      label: "Verified, deliverable",
      value: r.verified,
      tone: "good",
    });
  if (undeliverable > 0)
    tiles.push({
      label: "Undeliverable, suppressed",
      value: undeliverable,
      tone: "warn",
    });
  if (alreadySuppressed > 0)
    tiles.push({
      label: "Already suppressed",
      value: alreadySuppressed,
      tone: "muted",
    });
  return tiles;
}
