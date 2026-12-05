import { extractItems, request } from "./audience-request";
import type {
  AudiencePageParams,
  AudienceSearchParams,
  AudienceSegment,
  AudienceSegmentDetail,
  CreateSegmentBody,
  DeleteSegmentOptions,
  DeleteSegmentResult,
  SegmentMemberRemoveResult,
  SegmentMembersAddResult,
} from "./contracts";

export const audienceSegmentsService = {
  listSegments(params?: AudienceSearchParams, orgId?: string) {
    return request<
      | { items?: AudienceSegment[]; data?: AudienceSegment[] }
      | AudienceSegment[]
    >({ method: "GET", url: "/audience/segments", params }, orgId).then((res) =>
      extractItems<AudienceSegment>(res)
    );
  },

  createSegment(body: CreateSegmentBody, orgId?: string) {
    return request<AudienceSegment>(
      { method: "POST", url: "/audience/segments", data: body },
      orgId
    );
  },

  /** `PATCH /audience/segments/{id}` `{ name }` - rename a list. */
  renameSegment(id: string, name: string, orgId?: string) {
    return request<AudienceSegment>(
      {
        method: "PATCH",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        data: { name },
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/segments/{id}` - remove the saved view only. The backing
   * tag and every contact are left alone; the response reports `contactsKept`.
   */
  deleteSegment(id: string, opts?: DeleteSegmentOptions, orgId?: string) {
    return request<DeleteSegmentResult>(
      {
        method: "DELETE",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        // Only send a body for the destructive variant; the plain delete stays
        // bodyless. confirmCount must match the live member count server-side.
        data: opts?.deleteContacts
          ? { deleteContacts: true, confirmCount: opts.confirmCount }
          : undefined,
      },
      orgId
    );
  },

  /**
   * `DELETE /audience/segments/{id}/members/{profileId}` - remove one contact
   * from a list (detaches the backing tag). The contact itself is kept.
   */
  removeSegmentMember(id: string, profileId: string, orgId?: string) {
    return request<SegmentMemberRemoveResult>(
      {
        method: "DELETE",
        url: `/audience/segments/${encodeURIComponent(
          id
        )}/members/${encodeURIComponent(profileId)}`,
      },
      orgId
    );
  },

  /** `GET /audience/segments/{id}` - list/tag detail + a paginated member page. */
  getSegment(id: string, params?: AudiencePageParams, orgId?: string) {
    return request<AudienceSegmentDetail>(
      {
        method: "GET",
        url: `/audience/segments/${encodeURIComponent(id)}`,
        params,
      },
      orgId
    );
  },

  /** `POST /audience/segments/{id}/members` - add contacts to a list. */
  addSegmentMembers(segmentId: string, profileIds: string[], orgId?: string) {
    return request<SegmentMembersAddResult>(
      {
        method: "POST",
        url: `/audience/segments/${encodeURIComponent(segmentId)}/members`,
        data: { profileIds },
      },
      orgId
    );
  },
};
