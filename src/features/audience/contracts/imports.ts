/**
 * Backend contracts for the audience imports API family.
 *
 * Mirrors `docs/backend.md` imports section. Types only - no runtime code.
 */

export type AudienceImportExportFormat = "csv" | "json";

/**
 * Platforms whose CSV export headers the backend auto-maps when passed as
 * `?platform=` on `POST /audience/imports` (docs/backend.md 2026-07-16).
 * Explicit `mapping` entries still override the preset.
 */
export type AudienceImportPlatform =
  | "mailchimp"
  | "constant_contact"
  | "sendgrid"
  | "sparkpost"
  | "postmark"
  | "hubspot"
  | "substack";

/** A CSV/JSON file plus how to read it, shared by every upload-style import call. */
export interface ImportUploadInput {
  file: File;
  format?: AudienceImportExportFormat;
  mapping?: Record<string, string>;
  /**
   * Platform preset (`?platform=mailchimp|…`): the backend auto-maps that
   * platform's CSV export headers; explicit `mapping` entries override.
   */
  platform?: AudienceImportPlatform | string;
  query?: Record<string, string | number | boolean | undefined>;
}

/** Input of `POST /audience/imports`. */
export interface CreateImportJobInput extends ImportUploadInput {
  options?: Record<string, unknown>;
}

/** Input of `POST /audience/imports/estimate`. */
export interface EstimateImportInput extends Pick<
  ImportUploadInput,
  "file" | "format"
> {
  dedupeKey?: string;
}

/** Input of the over-cap import upgrade checkout. */
export interface ImportUpgradeCheckoutInput extends ImportUploadInput {
  billingCycle?: "monthly" | "annual";
  paymentMethod?: "card" | "crypto";
}

/** Body of `POST /audience/exports`. */
export interface CreateExportJobBody {
  format: AudienceImportExportFormat;
  filters?: Record<string, unknown>;
  fields?: string[];
  includeAttributes?: boolean;
  includeTags?: boolean;
  sort?: { by: string; direction: "asc" | "desc" };
}

/**
 * `POST /audience/imports/estimate` response (backend 2026-10-23): a dry,
 * no-write pre-check the UI runs before committing an import. It answers two
 * questions the real import would otherwise only surface by failing: can a PAYG
 * wallet cover the verification cost, and will the import exceed the plan's
 * contact cap.
 *
 * Money is a hard gate (`willExceedBalance`); the cap is a warning only
 * (`willExceedCap`) - over-cap rows are quarantined, not rejected.
 */
export interface AudienceImportEstimate {
  /** Rows parsed from the uploaded file (header excluded). */
  contacts: number;
  /** Whether the org bills usage from a prepaid wallet. */
  isPayg: boolean;
  /**
   * Projected PAYG verification cost in USD: addresses beyond the plan
   * allowance times the ONS+ rate. Always 0 for non-PAYG orgs and for
   * wallet-dedupe imports (no emails are verified).
   */
  estimatedCostUsd: number;
  /** Current usage-wallet balance in USD (0 for non-PAYG). */
  walletBalanceUsd: number;
  /** True when the cost exceeds the wallet balance: the UI must block + prompt a top-up. */
  willExceedBalance: boolean;
  /** USD to top up to cover this import (0 when the wallet already covers it). */
  shortfallUsd: number;
  /** Plan contact cap, or null when unlimited. */
  contactLimit: number | null;
  /** Contacts already in the org. */
  existingContacts: number;
  /** Remaining cap room (`contactLimit - existingContacts`), or null when unlimited. */
  headroom: number | null;
  /** True when the row count exceeds the headroom: a warning, not a block. */
  willExceedCap: boolean;
  /** How many rows would be quarantined over the cap (0 when within it). */
  overCapBy: number;
  /**
   * When over cap, whether raising the plan to cover the file would actually
   * cost money (the proration is at/above Stripe's card minimum). `false` means
   * the plan already prices these contacts - the import can run silently and the
   * capacity is raised, with the higher contact pricing collected at renewal.
   * Backend 2026-10-27; absent on older responses (treated as "chargeable", so
   * the gate still shows).
   */
  requiresPaidUpgrade?: boolean;
  /** The one-time upgrade proration in USD (0 when no paid upgrade is needed). */
  upgradeChargeUsd?: number;
}

/**
 * `POST /billing/checkout/import-upgrade` response (backend 2026-10-23): the
 * "upgrade & import" flow. The import is held server-side (AWAITING_PAYMENT) and
 * a plan-upgrade checkout is returned; on payment the backend raises the cap and
 * resumes the import in the background, so the user can leave the page.
 *
 * NO-CHARGE case (backend 2026-10-27): when the upgrade prorates below Stripe's
 * card minimum (the plan already covers these contacts), the backend raises the
 * capacity and runs the import immediately - `checkout` is `null` and
 * `noChargeRequired` is true. There is nothing to pay and nowhere to redirect.
 */
export interface ImportUpgradeCheckout {
  /** The held import job that resumes once the upgrade is paid (or the running job in the no-charge case). */
  jobId: string;
  /** Contact capacity the upgrade buys (existing + imported), the new plan size. */
  targetContacts: number;
  /** Contacts already in the org. */
  existingContacts: number;
  /** Rows in the file. */
  importContacts: number;
  /** Rows that would have been over the old cap. */
  overCapBy: number;
  /** True when no payment was needed: the import is already running. */
  noChargeRequired?: boolean;
  /**
   * Checkout to send the user to; `url` is the hosted payment page. `null` in
   * the no-charge case, where the import is already running.
   */
  checkout: {
    url?: string;
    paymentUrl?: string;
    sessionId?: string;
    plan?: string;
    cycle?: string;
  } | null;
}

/** One platform preset from `GET /audience/imports/presets`. */
export interface AudienceImportPreset {
  /** Platform id. The backend sends it as `key` (verified 2026-12-10). */
  platform: AudienceImportPlatform | string;
  label: string;
  /** CSV header → audience field map, when the backend exposes it. */
  mapping?: Record<string, string>;
  /** Export headers the preset maps ("Email Address", ...); names only, no targets (2026-12-10). */
  mappedColumns?: string[];
}

export type AudienceJobState =
  "queued" | "processing" | "completed" | "failed" | "cancelled";

/** One labelled outcome in the per-import report (see GET .../imports/:id/report). */
export interface AudienceImportReportBucket {
  key: string;
  label: string;
  count: number;
  description: string;
  tone: "positive" | "neutral" | "warning" | "negative";
  /** A CSV of the affected rows, when one was produced. */
  fileUrl?: string | null;
  /** True when the count is a derived floor, not an exact persisted counter. */
  approximate?: boolean;
}

export interface AudienceImportReport {
  jobId: string;
  status: string;
  dryRun: boolean;
  format: string;
  createdAt: string | null;
  finishedAt: string | null;
  totalRows: number | null;
  imported: number;
  buckets: AudienceImportReportBucket[];
  summary: string;
}

export interface AudienceImportJobStatus {
  jobId: string;
  state: AudienceJobState | string;
  format?: AudienceImportExportFormat | string;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  progress?: number;
  totalRows?: number;
  processedRows?: number;
  createdCount?: number;
  updatedCount?: number;
  skippedCount?: number;
  errorCount?: number;
  // Rows stored but held UNMAILABLE because they crossed the plan contact cap.
  // Not errors, not lost - released when capacity frees up. `undefined` means
  // the job predates quarantine; `0` means nothing was held (render these two
  // differently).
  quarantinedCount?: number;
  errorSample?: AudienceImportIssue[];
  // Rows that imported but with something missing (e.g. no resolvable wallet).
  // Same shape as `errorSample`, but a different statement: the row LANDED.
  // Codes include WALLET_UNRECOGNISED / WALLET_NAME_NOT_RESOLVED; `message` is
  // written for the customer - render it verbatim.
  warnings?: AudienceImportIssue[];
  // Present once the import verifier pass ran (absent on dry-run / pre-feature
  // jobs). `good` = imported + mailable, `bad` = newly suppressed this import
  // (undeliverable), `suppressed` = already suppressed before this import.
  verification?: {
    good?: number;
    bad?: number;
    suppressed?: number;
    deepVerified?: number;
    capReached?: boolean;
    rejectedListAvailable?: boolean;
    suppressedListAvailable?: boolean;
  };
  // Opaque backend summary blob; some deployments nest warnings/counts here.
  result?: Record<string, unknown>;
}

/** One per-row import issue - an error (row dropped) or a warning (row kept). */
export interface AudienceImportIssue {
  rowNumber?: number;
  key?: string;
  message?: string;
  code?: string;
  severity?: string;
}

export interface AudienceExportJobStatus {
  jobId: string;
  state: AudienceJobState | string;
  format?: AudienceImportExportFormat | string;
  createdAt?: string;
  startedAt?: string;
  finishedAt?: string;
  progress?: number;
  totalRows?: number;
  processedRows?: number;
  downloadUrl?: string;
  expiresAt?: string;
  fileSizeBytes?: number;
}

/** Result of `POST .../cancel` on an import or export job. */
export interface AudienceJobCancelResult {
  success?: boolean;
  jobId?: string;
  state?: string;
}

/** `POST /audience/imports`: the new job id (`jobId` or `id`) plus status. */
export interface AudienceImportJobCreated extends AudienceImportJobStatus {
  id?: string;
}

/** `POST /audience/exports`: the new job id (`jobId` or `id`) plus status. */
export interface AudienceExportJobCreated extends AudienceExportJobStatus {
  id?: string;
}
