/**
 * Backend contracts for audience tags and attribute lookups.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

export interface AudienceTag {
  /** Stable tag id - renames/deletes target this, never the name. */
  id?: string;
  name: string;
  [key: string]: unknown;
}

/** `{ id, name }` for a list a tag backs (carried on `TAG_BACKS_LISTS`). */
export interface TagBackedList {
  id: string;
  name: string;
}

/** Success shape of `DELETE /audience/tags/{tagId}`. */
export interface DeleteTagResult {
  deleted?: boolean | number;
  detachedFrom?: number;
  listsAffected?: number;
}

export interface AudienceAttributeKey {
  key: string;
  type: "string" | "number" | "boolean" | "date" | string;
  label?: string;
  exampleValues?: string[];
  countProfiles?: number;
}

export interface AudienceAttributeValue {
  value: string;
  count: number;
}

export interface AudienceAttributeValuesResponse {
  key: string;
  values: AudienceAttributeValue[];
}

/** Body of `POST /audience/tags`. */
export interface CreateTagBody {
  name: string;
}

/** Body of `PUT /audience/profiles/{id}/tags`. */
export interface AddProfileTagsBody {
  tags: string[];
}
