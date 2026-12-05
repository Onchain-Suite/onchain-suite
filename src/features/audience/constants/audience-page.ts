import { PRIVATE_ROUTES } from "@/config/app-routes";

/** Rows per page of the client-paginated Lists table. */
export const LISTS_PAGE_SIZE = 10;

export const IMPORT_EXPORT_HREF = `${PRIVATE_ROUTES.AUDIENCE}/import-export`;

/**
 * `fields` adds the org's contact field values (v2.5). An older backend
 * ignores the unknown include token, so it is safe to always send.
 */
export const PROFILES_INCLUDE = "wallets,attributes,tags,lastAction,fields";

/** Poll cadence for import, export and wallet-sync jobs. */
export const JOB_POLL_INTERVAL_MS = 1500;

/** How long the "copied" check stays on a copied row. */
export const COPY_FLASH_MS = 1200;

/** The word a user types to confirm "Delete all contacts". */
export const DELETE_CONFIRM_WORD = "DELETE";

/**
 * The page reads every list through one 100-row call, shared with the forms,
 * automations and import screens.
 */
export const LISTS_QUERY_PARAMS = { limit: 100 } as const;

/** Name of the system segment/tag that materializes the suppression list. */
export const SUPPRESSED_TAG_NAME = "suppressed-email";
export const SUPPRESSED_SEGMENT_NAME = "suppressed emails";

/** Query-key prefixes the page invalidates (first segments of the audience keys). */
export const AUDIENCE_KEY_ROOT = ["audience"] as const;
export const AUDIENCE_OVERVIEW_KEY = ["audience", "overview"] as const;
export const AUDIENCE_SEGMENTS_KEY = ["audience", "segments"] as const;
export const AUDIENCE_TAGS_KEY = ["audience", "tags"] as const;
export const AUDIENCE_SYNC_KEY = ["audience", "sync"] as const;

export const CONTACTS_EMPTY_PREVIEW_COLUMNS = [
  "Contact",
  "Reachable on",
  "Stage",
  "Last active",
];
