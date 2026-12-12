import type { OrgRole } from "@/hooks/client/use-my-org-role";

/**
 * Whether a role may change org-wide settings. The backend enforces it (writes
 * are OWNER/ADMIN only); this only gates the UI. An unknown role (still
 * loading, errored, no org) is not allowed, so members never see edit controls
 * flash.
 */
export function canEditOrgSettings(role: OrgRole | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN";
}
