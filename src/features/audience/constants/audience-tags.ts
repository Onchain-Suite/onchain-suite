/** Contacts shown per page in a tag's member detail. */
export const TAG_MEMBERS_PER_PAGE = 25;

/** Tags shown per page in the tags table (paginated client-side). */
export const TAGS_PER_PAGE = 10;

/** Most tags whose contact count is fetched via `listProfiles` in one go. */
export const TAG_COUNTS_CAP = 60;

// A tag object may carry its contact count and last-updated timestamp under a
// few different field names depending on the backend build; read defensively.
export const TAG_COUNT_FIELDS: readonly string[] = [
  "contactCount",
  "contactsCount",
  "memberCount",
  "membersCount",
  "profileCount",
  "profilesCount",
  "count",
  "size",
];

export const TAG_UPDATED_FIELDS: readonly string[] = [
  "updatedAt",
  "updated_at",
  "lastUpdated",
  "lastUsedAt",
  "modifiedAt",
  "createdAt",
  "created_at",
];

/** Profile fields requested for a tag's member detail. */
export const TAG_MEMBERS_INCLUDE = "wallets,attributes,tags";
