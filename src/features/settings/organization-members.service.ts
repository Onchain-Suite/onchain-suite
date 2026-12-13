"use client";

import { isJsonObject } from "@/lib/utils";

import { request } from "@/settings/organization-members-request";
import type {
  AcceptInviteResult,
  CreateInviteBody,
  ListMembersParams,
  OrganizationInvite,
  OrganizationMember,
  UpdateMemberBody,
} from "@/settings/types/organization-members";
import {
  normalizeInvites,
  normalizeMembers,
  normalizeRole,
  pickString,
} from "@/settings/utils/organization-members-normalize";

export type {
  AcceptInviteResult,
  AssignableRole,
  CreateInviteBody,
  ListMembersParams,
  MemberPermissions,
  OrganizationInvite,
  OrganizationMember,
  OrganizationRole,
  UpdateMemberBody,
} from "@/settings/types/organization-members";
export {
  INVITE_RATE_LIMIT_MESSAGE,
  isRateLimitError,
  isSeatLimitError,
  OrganizationMembersError,
  SEATS_FULL_MESSAGE,
} from "@/settings/utils/organization-members-error";
export {
  normalizeInvites,
  normalizeMembers,
} from "@/settings/utils/organization-members-normalize";

/**
 * Typed service for the organization members + invites API family
 * (docs/backend.md - "Organization Members", 2026-07-14 follow-up 4).
 * Owns the URLs, the `x-org-id` header, `{ success, data }` envelope
 * unwrapping, and the normalized member/invite shapes consumed by the
 * settings Team members section and the invite-accept page.
 *
 * Backend guarantees worth knowing: the org creator is automatically OWNER,
 * owners cannot be downgraded/removed by others (last-owner protection), and
 * invite creation/resend is rate-limited at 5 requests per minute.
 */

export const organizationMembersService = {
  /** `GET /organizations/{orgId}/members` - paginated, searchable. */
  async listMembers(
    orgId: string,
    params?: ListMembersParams
  ): Promise<OrganizationMember[]> {
    const payload = await request<unknown>(
      {
        method: "GET",
        url: `/organizations/${orgId}/members`,
        params: {
          page: params?.page,
          limit: params?.limit,
          search: params?.search,
        },
      },
      orgId
    );
    return normalizeMembers(payload);
  },

  /**
   * `PATCH /organizations/{orgId}/members/{userId}` - change role and/or
   * enabled status. Owners cannot be downgraded (backend-enforced).
   */
  updateMember(orgId: string, userId: string, body: UpdateMemberBody) {
    return request<unknown>(
      {
        method: "PATCH",
        url: `/organizations/${orgId}/members/${userId}`,
        data: body,
      },
      orgId
    );
  },

  /** `DELETE /organizations/{orgId}/members/{userId}` (last-owner protected). */
  removeMember(orgId: string, userId: string) {
    return request<unknown>(
      {
        method: "DELETE",
        url: `/organizations/${orgId}/members/${userId}`,
      },
      orgId
    );
  },

  /**
   * `POST /organizations/{orgId}/invites` - sends a branded invite email.
   * Rate-limited at 5/min; a 429 surfaces {@link INVITE_RATE_LIMIT_MESSAGE}.
   */
  createInvite(orgId: string, body: CreateInviteBody) {
    return request<unknown>(
      {
        method: "POST",
        url: `/organizations/${orgId}/invites`,
        data: body,
      },
      orgId
    );
  },

  /** `GET /organizations/{orgId}/invites` - pending invites. */
  async listInvites(orgId: string): Promise<OrganizationInvite[]> {
    const payload = await request<unknown>(
      { method: "GET", url: `/organizations/${orgId}/invites` },
      orgId
    );
    return normalizeInvites(payload);
  },

  /**
   * `POST /organizations/{orgId}/invites/{inviteId}/resend` - refreshed
   * token + new branded email. Rate-limited at 5/min.
   */
  resendInvite(orgId: string, inviteId: string) {
    return request<unknown>(
      {
        method: "POST",
        url: `/organizations/${orgId}/invites/${inviteId}/resend`,
      },
      orgId
    );
  },

  /**
   * `POST /invites/{token}/accept` - global endpoint (not org-scoped, no
   * `x-org-id` header) that joins the authenticated user to the inviting org.
   */
  async acceptInvite(token: string): Promise<AcceptInviteResult> {
    const payload = await request<unknown>(
      {
        method: "POST",
        url: `/invites/${encodeURIComponent(token)}/accept`,
      },
      null
    );
    const data = isJsonObject(payload) ? payload : undefined;
    const organization = isJsonObject(data?.organization)
      ? data.organization
      : undefined;
    const roleRaw = pickString(data?.role);
    return {
      organizationId:
        pickString(data?.organizationId, organization?.id) ?? null,
      organizationName:
        pickString(data?.organizationName, organization?.name, data?.orgName) ??
        null,
      role: roleRaw ? normalizeRole(roleRaw) : null,
    };
  },
};
