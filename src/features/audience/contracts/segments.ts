/**
 * Backend contracts for the audience segments (lists), attributes and
 * suppressions request shapes.
 *
 * Mirrors `docs/backend.md` audience section. Types only - no runtime code.
 */

/** Page-and-limit query shared by the paged audience lists. */
export interface AudiencePageParams {
  page?: number;
  limit?: number;
}

/** `?q=&limit=` query of the segment and attribute lookups. */
export interface AudienceSearchParams {
  q?: string;
  limit?: number;
}

/** Query of `GET /audience/suppressions`. */
export interface AudienceSuppressionsParams extends AudiencePageParams {
  search?: string;
}

/** Body of `POST /audience/segments`. */
export interface CreateSegmentBody {
  name: string;
  criteria?: unknown;
}

/** Body of the destructive variant of `DELETE /audience/segments/{id}`. */
export interface DeleteSegmentOptions {
  deleteContacts?: boolean;
  confirmCount?: number;
}

/** `DELETE /audience/segments/{id}/members/{profileId}` result. */
export interface SegmentMemberRemoveResult {
  removed: boolean;
  count: number;
}

/** `POST /audience/segments/{id}/members` result. */
export interface SegmentMembersAddResult {
  added?: number;
  skipped?: number;
  count?: number;
}
