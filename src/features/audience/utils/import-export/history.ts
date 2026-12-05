import { formatCount } from "@/utils/number-format";

import { safeJsonParse } from "./json";
import type {
  AudienceExportJobStatus,
  AudienceImportExportFormat,
  AudienceImportJobStatus,
} from "@/audience/audience.service";
import { HISTORY_LIMIT } from "@/audience/constants/import-export";
import type {
  ExportHistoryItem,
  ExportHistoryStatus,
  ImportHistoryItem,
  ImportHistoryStatus,
  ImportHistoryView,
} from "@/audience/types/import-export";

/** Stored history rows from localStorage text (bad input gives an empty list). */
export function parseStoredHistory<T>(raw: string | null): T[] {
  const parsed = typeof raw === "string" ? safeJsonParse(raw) : null;
  const rows = Array.isArray(parsed) ? parsed : [];
  return rows
    .filter((x) => x && typeof x === "object")
    .slice(0, HISTORY_LIMIT) as T[];
}

/** Fingerprint of the fields a poll can change, to skip no-op updates. */
export const importHistorySignature = (x: ImportHistoryItem) =>
  [
    x.status,
    x.processedRows,
    x.createdCount,
    x.updatedCount,
    x.errorCount,
    x.warningCount,
    x.quarantinedCount,
  ].join("|");

/** Fold a polled import job into its history row. */
export const mergeImportJobStatus = (
  item: ImportHistoryItem,
  s: AudienceImportJobStatus
): ImportHistoryItem => ({
  ...item,
  status: (String(s.state ?? "") as ImportHistoryStatus) || item.status,
  processedRows: s.processedRows ?? item.processedRows,
  totalRows: s.totalRows ?? item.totalRows,
  createdCount: s.createdCount ?? item.createdCount,
  updatedCount: s.updatedCount ?? item.updatedCount,
  errorCount: s.errorCount ?? item.errorCount,
  warningCount: s.warnings?.length ?? item.warningCount,
  quarantinedCount:
    typeof s.quarantinedCount === "number"
      ? s.quarantinedCount
      : item.quarantinedCount,
});

/** Fold a polled export job into its history row. */
export const mergeExportJobStatus = (
  item: ExportHistoryItem,
  s: AudienceExportJobStatus
): ExportHistoryItem => ({
  ...item,
  status: (String(s.state ?? "") as ExportHistoryStatus) || item.status,
  processedRows: s.processedRows ?? item.processedRows,
  totalRows: s.totalRows ?? item.totalRows,
  fileSizeBytes: s.fileSizeBytes ?? item.fileSizeBytes,
  format: (s.format as AudienceImportExportFormat | undefined) ?? item.format,
});

/** Comma-joined ids of rows still waiting on the worker. */
export const pendingImportKey = (history: ImportHistoryItem[]): string =>
  history
    .filter((x) => x.status === "queued" || x.status === "processing")
    .map((x) => x.jobId)
    .join(",");

/** The HTTP status carried on the `cause` of a service error, if any. */
export const causeHttpStatus = (err: unknown): number | undefined =>
  (err as { cause?: { response?: { status?: number } } })?.cause?.response
    ?.status;

/** Badge, notes and state flags for one import-history row. */
export function describeImportHistoryItem(
  item: ImportHistoryItem
): ImportHistoryView {
  const warnings = item.warningCount ?? 0;
  const quarantined = item.quarantinedCount ?? 0;
  const errors = item.errorCount ?? 0;
  const isDone = item.status === "completed";
  const isFailed = item.status === "failed" || item.status === "cancelled";
  const isPending = item.status === "queued" || item.status === "processing";
  const isExpired = item.status === "expired";
  // A "completed" import that discarded wallets or held rows landed, but not
  // cleanly - flag it amber so the history never shows a clean green check on a
  // job the customer needs to look at.
  const hasNotes = isDone && (warnings > 0 || quarantined > 0 || errors > 0);
  const badge = isFailed
    ? {
        label: item.status === "cancelled" ? "Cancelled" : "Failed",
        className: "bg-destructive/10 text-destructive",
      }
    : isExpired
      ? {
          label: "No longer available",
          className: "bg-muted text-muted-foreground",
        }
      : hasNotes
        ? {
            label: "Completed with warnings",
            className: "bg-warning-bg text-warning",
          }
        : isDone
          ? { label: "Completed", className: "bg-success-bg text-success" }
          : {
              label: item.status === "queued" ? "Queued" : "Processing",
              className: "bg-primary/10 text-link",
            };
  const notes: string[] = [];
  if (typeof item.processedRows === "number") {
    notes.push(`${formatCount(item.processedRows)} processed`);
  }
  if (errors > 0) notes.push(`${formatCount(errors)} errors`);
  if (warnings > 0) notes.push(`${formatCount(warnings)} without a wallet`);
  if (quarantined > 0) {
    notes.push(`${formatCount(quarantined)} awaiting capacity`);
  }
  return { badge, notes, isDone, isFailed, isPending, isExpired, hasNotes };
}
