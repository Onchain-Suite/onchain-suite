import type {
  AudienceImportExportFormat,
  AudienceImportIssue,
} from "@/audience/audience.service";
import type { EstimateImportInput } from "@/audience/contracts";

export type ImportStep = "upload" | "mapping" | "complete";
export type ActiveTab = "import" | "export";

export interface ImportStepDef {
  id: ImportStep;
  label: string;
}

export interface CSVColumn {
  header: string;
  sample: string[];
  mappedTo: string;
}

export type ImportHistoryStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled"
  // Client-only terminal state: the backend no longer knows this job (404 on
  // poll - e.g. a job from an older backend/DB), so stop spinning "Queued".
  | "expired";

export type ExportHistoryStatus =
  "queued" | "processing" | "completed" | "failed" | "cancelled";

export interface ImportHistoryItem {
  jobId: string;
  fileName: string;
  format: AudienceImportExportFormat;
  createdAt: string;
  status: ImportHistoryStatus;
  processedRows?: number;
  totalRows?: number;
  createdCount?: number;
  updatedCount?: number;
  errorCount?: number;
  warningCount?: number;
  quarantinedCount?: number;
}

export interface ExportHistoryItem {
  jobId: string;
  format: AudienceImportExportFormat;
  createdAt: string;
  status: ExportHistoryStatus;
  processedRows?: number;
  totalRows?: number;
  fileSizeBytes?: number;
}

export type EstimateImportVars = Required<
  Pick<EstimateImportInput, "file" | "format">
>;

export interface PreviewTable {
  headers: string[];
  rows: string[][];
}

export interface SnippetPreview {
  table: PreviewTable | null;
  text: string;
}

export interface ImportResultSummary {
  // Row counts are `null` when the job did not report them: unknown renders
  // as "-", never as 0 (CLAUDE.md directive 6).
  processed: number | null;
  created: number | null;
  updated: number | null;
  skipped: number | null;
  failed: number | null;
  // Rows kept but held over the plan cap. `null` = job predates quarantine
  // (hide the line); `0` = none held (still show it, so the customer knows).
  quarantined: number | null;
  // Rows that imported with something missing (e.g. no resolvable wallet).
  warnings: AudienceImportIssue[];
  verified: number | null;
  undeliverable: number | null;
  alreadySuppressed: number | null;
  deepVerified: number | null;
  capReached: boolean;
  rejectedListAvailable: boolean;
  suppressedListAvailable: boolean;
}

// Set when a job ends in `failed` (incl. ORPHANED): the backend writes a
// customer-facing sentence in errorSample[0].message - we render it verbatim.
export interface ImportFailure {
  message: string;
  code?: string;
}

export interface PendingExport {
  estimatedRows: number | null;
}

/** The import whose outcome report (modal + PDF) is open. */
export interface ImportReportTarget {
  jobId: string;
  fileName: string;
}

export type ResultTone = "default" | "good" | "warn" | "muted" | "danger";

export interface ResultTile {
  label: string;
  value: number | null;
  tone: ResultTone;
}

export interface ImportBadge {
  label: string;
  className: string;
}

export interface ImportHistoryView {
  badge: ImportBadge;
  notes: string[];
  isDone: boolean;
  isFailed: boolean;
  isPending: boolean;
  isExpired: boolean;
  hasNotes: boolean;
}

export type ImportQueryParams = Record<
  string,
  string | number | boolean | undefined
>;
