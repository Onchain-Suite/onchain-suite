export type SendTab = "segments" | "lists" | "tags" | "contacts" | "everyone";

export interface SendTabOption {
  key: SendTab;
  label: string;
}

export const SEND_TABS: readonly SendTabOption[] = [
  { key: "everyone", label: "Everyone" },
  { key: "lists", label: "Lists" },
  { key: "tags", label: "Tags" },
  { key: "contacts", label: "Contacts" },
  { key: "segments", label: "Segments" },
];

/** Page size of the contact picker; larger audiences are searched server-side. */
export const CONTACTS_PAGE_LIMIT = 200;
/** Page size of the sample the client-side reachability count is computed from. */
export const REACH_SAMPLE_LIMIT = 200;
export const CONTACT_SEARCH_DEBOUNCE_MS = 300;

/** Autosync debounce; the backend rate-limits these endpoints (3 req / 10s). */
export const SYNC_DEBOUNCE_MS = 800;
/** The rate-limit budget resets every 10s; retry once after the window. */
export const SYNC_RATE_LIMIT_RETRY_MS = 11_000;

export const SMART_SENDING_WINDOW_MIN_HOURS = 1;
export const SMART_SENDING_WINDOW_MAX_HOURS = 168;

/** Shown when the estimate does not report how long "unengaged" means. */
export const DEFAULT_SUNSET_INACTIVE_DAYS = 180;

export type UtmFieldName =
  "utmSource" | "utmMedium" | "utmCampaign" | "utmTerm" | "utmContent";

export interface UtmField {
  name: UtmFieldName;
  label: string;
  placeholder: string;
}

export const UTM_FIELDS: readonly UtmField[] = [
  { name: "utmSource", label: "source", placeholder: "onchain_suite" },
  { name: "utmMedium", label: "medium", placeholder: "email" },
  { name: "utmCampaign", label: "campaign", placeholder: "spring_launch" },
  { name: "utmTerm", label: "term", placeholder: "optional" },
  { name: "utmContent", label: "content", placeholder: "optional" },
];
