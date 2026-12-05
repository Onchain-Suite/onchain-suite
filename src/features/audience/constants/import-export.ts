import type { ImportStepDef } from "@/audience/types/import-export";

export interface ImportFieldOption {
  value: string;
  label: string;
}

export const FIELD_OPTIONS: ImportFieldOption[] = [
  { value: "", label: "Skip this column" },
  { value: "email", label: "Email" },
  { value: "name", label: "Name" },
  { value: "wallet", label: "Wallet Address" },
  { value: "tags", label: "Tags" },
  { value: "status", label: "Status" },
  { value: "chain", label: "Chain" },
  { value: "notes", label: "Notes" },
  // Channel handles. Optional - the backend also auto-detects these headers, but
  // offering them lets a column with an odd name be mapped by hand. Each resolves
  // to attributes.<channel>, the key the audience table + slide-over read.
  { value: "x", label: "X / Twitter" },
  { value: "telegram", label: "Telegram" },
  { value: "discord", label: "Discord" },
  { value: "farcaster", label: "Farcaster" },
  { value: "custom", label: "Custom Field" },
];

// Radix Select reserves "" to clear selection, so the "Skip this column"
// option is represented by this sentinel and mapped back to "" on change.
export const SKIP_VALUE = "__skip";

// Same sentinel trick for the platform preset select's "none/custom" option.
export const PLATFORM_NONE = "__custom";

export const IMPORT_STEPS: ImportStepDef[] = [
  { id: "upload", label: "Upload" },
  { id: "mapping", label: "Map Fields" },
  { id: "complete", label: "Complete" },
];

export interface ExpectedField {
  key: string;
  required: boolean;
  note: string;
}

export const EXPECTED_FIELDS: ExpectedField[] = [
  { key: "email", required: true, note: "Primary identifier" },
  { key: "name", required: false, note: "Display name" },
  { key: "wallet", required: false, note: "0x… or address" },
  { key: "tags", required: false, note: "Comma-separated" },
  { key: "status", required: false, note: "subscribed / unsubscribed" },
  { key: "chain", required: false, note: "e.g. eth-mainnet" },
  { key: "notes", required: false, note: "Free text" },
];

export const IMPORT_HISTORY_KEY = "onchain.audience.importHistory.v1";
export const EXPORT_HISTORY_KEY = "onchain.audience.exportHistory.v1";
export const HISTORY_LIMIT = 50;
/** Rows of history rendered per list. */
export const HISTORY_VISIBLE = 10;

/** Largest upload accepted client-side. */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

// Files the authenticated proxy can estimate in one request. A larger file
// skips the client gate and relies on the backend's own pre-import check (it
// falls back to the empty-wallet gate above its own count threshold), so a
// big import is never blocked from running by a failed estimate.
export const ESTIMATE_MAX_BYTES = 4 * 1024 * 1024;

/** How much of the file is read to build the mapping + table preview. */
export const PREVIEW_READ_BYTES = 200_000;
/** How much of the file is read for the text/JSON snippet preview. */
export const SNIPPET_READ_BYTES = 50_000;

/** Poll interval for import/export jobs and pending-history reconcile. */
export const JOB_POLL_MS = 1500;
export const RECONCILE_POLL_MS = 3000;

export const EXPORT_TERMINAL_STATES = ["completed", "failed", "cancelled"];
