export type OrganizationRole = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";

/** Roles that can be assigned via invite or role change (OWNER is not). */
export type AssignableRole = "ADMIN" | "EDITOR" | "VIEWER";

export interface MemberPermissions {
  canManageMembers: boolean;
  canManageSenderIdentities: boolean;
  canEditCampaigns: boolean;
  canSendEmail: boolean;
  canLaunchCampaigns: boolean;
  canViewSettings: boolean;
}

/** Normalized row from `GET /organizations/{orgId}/members`. */
export interface OrganizationMember {
  userId: string;
  name: string;
  email: string;
  role: OrganizationRole;
  roleLabel: string;
  twoFactorEnabled: boolean;
  isEnabled: boolean;
  avatarUrl: string | null;
  joinedAt: string | null;
  permissions: MemberPermissions | null;
}

/** Normalized row from `GET /organizations/{orgId}/invites`. */
export interface OrganizationInvite {
  id: string;
  email: string;
  role: OrganizationRole;
  roleLabel: string;
  /** Planned permissions for the invited role (backend-provided). */
  permissions: MemberPermissions | null;
}

export interface ListMembersParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface UpdateMemberBody {
  role?: AssignableRole;
  isEnabled?: boolean;
}

export interface CreateInviteBody {
  email: string;
  role: AssignableRole;
}

/** Best-effort typed result of `POST /invites/{token}/accept`. */
export interface AcceptInviteResult {
  organizationId: string | null;
  organizationName: string | null;
  role: OrganizationRole | null;
}
