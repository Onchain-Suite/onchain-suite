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

/** Success shape of `DELETE /audience/segments/{id}` (a list is a saved view;
 *  the backing tag and every contact are kept). */
export interface DeleteSegmentResult {
  deleted?: boolean | number;
  contactsKept?: number;
  contactsDeleted?: number;
}

export interface AudienceSegment {
  id: string;
  name: string;
  count?: number;
  starred?: boolean;
  criteria?: unknown;
  updatedAt?: string;
  /**
   * Channels the list can actually deliver on, computed live from members
   * (email = deliverable + non-suppressed; push = connected wallet). From
   * `GET /audience/segments` (docs/backend.md 2026-08-13). Undefined on older
   * responses that predate the field.
   */
  reachableVia?: ("email" | "push")[];
  [key: string]: unknown;
}

/** A member row from `GET /audience/segments/{id}` (list/tag detail). */
export interface AudienceSegmentMember {
  id: string;
  name?: string;
  email?: string;
  walletAddress?: string;
  emailReachable?: boolean;
  pushReachable?: boolean;
  tags?: string[];
  addedAt?: string;
  [key: string]: unknown;
}

/** `GET /audience/segments/{id}` - the list plus a paginated member page. */
export interface AudienceSegmentDetail extends AudienceSegment {
  members?: {
    data?: AudienceSegmentMember[];
    items?: AudienceSegmentMember[];
    meta?: {
      page?: number;
      limit?: number;
      totalItems?: number;
      totalPages?: number;
    };
  };
}
