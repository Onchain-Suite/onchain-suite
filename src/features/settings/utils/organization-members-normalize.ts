import { isJsonObject } from "@/lib/utils";

import type {
  MemberPermissions,
  OrganizationInvite,
  OrganizationMember,
  OrganizationRole,
} from "@/settings/types/organization-members";

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

const toArray = (payload: unknown): unknown[] => {
  const root = extractData<unknown>(payload);
  if (Array.isArray(root)) return root;
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items;
  if (isJsonObject(root) && Array.isArray(root.members)) return root.members;
  if (isJsonObject(root) && Array.isArray(root.invites)) return root.invites;
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data;
  return [];
};

export const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

const pickBoolean = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
  }
  return undefined;
};

export const normalizeRole = (value: unknown): OrganizationRole => {
  const normalized = pickString(value)?.toUpperCase();
  if (
    normalized === "OWNER" ||
    normalized === "ADMIN" ||
    normalized === "EDITOR" ||
    normalized === "VIEWER"
  ) {
    return normalized;
  }
  return "VIEWER";
};

const normalizeRoleLabel = (value: unknown, role: OrganizationRole) => {
  const label = pickString(value);
  if (label) return label;
  return role.charAt(0) + role.slice(1).toLowerCase();
};

const normalizePermissions = (value: unknown): MemberPermissions | null => {
  if (!isJsonObject(value)) return null;
  return {
    canManageMembers: pickBoolean(value.canManageMembers) ?? false,
    canManageSenderIdentities:
      pickBoolean(value.canManageSenderIdentities) ?? false,
    canEditCampaigns: pickBoolean(value.canEditCampaigns) ?? false,
    canSendEmail: pickBoolean(value.canSendEmail) ?? false,
    canLaunchCampaigns: pickBoolean(value.canLaunchCampaigns) ?? false,
    canViewSettings: pickBoolean(value.canViewSettings) ?? false,
  };
};

/** Normalize `GET /organizations/{orgId}/members` rows. */
export const normalizeMembers = (payload: unknown): OrganizationMember[] =>
  toArray(payload)
    .map((entry, index) => {
      if (!isJsonObject(entry)) return null;
      // Member rows arrive flat ({email, name}) or better-auth style with a
      // nested user ({role, user: {email, name, image}}) - dropping nested
      // rows made owners see only themselves in the team list.
      const user = isJsonObject(entry.user) ? entry.user : undefined;
      const email = pickString(entry.email, entry.userEmail, user?.email);
      if (!email) return null;
      const role = normalizeRole(entry.role ?? entry.roleLabel);
      return {
        userId:
          pickString(entry.userId, user?.id, entry.id) ?? `${email}-${index}`,
        name:
          pickString(entry.name, entry.fullName, entry.userName, user?.name) ??
          email,
        email,
        role,
        roleLabel: normalizeRoleLabel(entry.roleLabel, role),
        twoFactorEnabled:
          pickBoolean(
            entry.twoFactorEnabled,
            entry.twoFAEnabled,
            user?.twoFactorEnabled
          ) ?? false,
        isEnabled: pickBoolean(entry.isEnabled, entry.enabled) ?? true,
        avatarUrl:
          pickString(entry.avatarUrl, entry.image, user?.image) ?? null,
        joinedAt: pickString(entry.joinedAt, entry.createdAt) ?? null,
        permissions: normalizePermissions(entry.permissions),
      } satisfies OrganizationMember;
    })
    .filter((row): row is OrganizationMember => Boolean(row));

/** Normalize `GET /organizations/{orgId}/invites` rows. */
export const normalizeInvites = (payload: unknown): OrganizationInvite[] =>
  toArray(payload)
    .map((entry, index) => {
      if (!isJsonObject(entry)) return null;
      const email = pickString(entry.email);
      if (!email) return null;
      const role = normalizeRole(entry.role ?? entry.roleLabel);
      return {
        id: pickString(entry.id, entry.inviteId) ?? `${email}-${index}`,
        email,
        role,
        roleLabel: normalizeRoleLabel(entry.roleLabel, role),
        permissions: normalizePermissions(
          entry.plannedPermissions ?? entry.permissions
        ),
      } satisfies OrganizationInvite;
    })
    .filter((row): row is OrganizationInvite => Boolean(row));
