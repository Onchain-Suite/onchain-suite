import { isJsonObject } from "@/lib/utils";

import { pickBooleanLike, pickString, toArray } from "./json-pick";
import type {
  CurrentMemberAccess,
  OrganizationMemberPermissions,
  SessionUserRef,
} from "@/campaigns/types/campaign-form";

export const normalizeMemberPermissions = (
  payload: unknown
): OrganizationMemberPermissions | undefined => {
  if (!isJsonObject(payload)) return undefined;
  return {
    canManageMembers: pickBooleanLike(payload.canManageMembers) ?? false,
    canManageSenderIdentities:
      pickBooleanLike(payload.canManageSenderIdentities) ?? false,
    canEditCampaigns: pickBooleanLike(payload.canEditCampaigns) ?? false,
    canSendEmail: pickBooleanLike(payload.canSendEmail) ?? false,
    canLaunchCampaigns: pickBooleanLike(payload.canLaunchCampaigns) ?? false,
    canViewSettings: pickBooleanLike(payload.canViewSettings) ?? false,
  };
};

/** Find the signed-in user in the org member list (by email or user id). */
export const normalizeCurrentMemberAccess = (
  payload: unknown,
  sessionUser: SessionUserRef | undefined
): CurrentMemberAccess | null => {
  const sessionEmail = sessionUser?.email?.trim().toLowerCase();
  const sessionUserId = sessionUser?.id?.trim();

  if (!sessionEmail && !sessionUserId) return null;

  for (const entry of toArray(payload)) {
    if (!isJsonObject(entry)) continue;
    const email = pickString(entry.email, entry.userEmail)?.toLowerCase();
    const id = pickString(entry.userId, entry.id);
    const matchesEmail = Boolean(sessionEmail && email === sessionEmail);
    const matchesId = Boolean(sessionUserId && id === sessionUserId);
    if (!matchesEmail && !matchesId) continue;

    return {
      id: id ?? email ?? "current-member",
      email: email ?? sessionEmail ?? "",
      roleLabel:
        pickString(entry.roleLabel, entry.role, entry.roleName) ?? "Viewer",
      isEnabled:
        pickBooleanLike(entry.isEnabled, entry.enabled, entry.active) ?? true,
      permissions: normalizeMemberPermissions(entry.permissions),
    };
  }

  return null;
};

/** A disabled member can neither send nor launch; otherwise only an explicit
 *  `false` permission blocks. */
export const canMemberDo = (
  access: CurrentMemberAccess | null | undefined,
  permission: "canSendEmail" | "canLaunchCampaigns"
): boolean =>
  access?.isEnabled === false
    ? false
    : access?.permissions?.[permission] !== false;
