"use client";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { canEditOrgSettings } from "@/settings/utils/org-role";

/** True when the current user is an owner or admin of the selected org. */
export function useCanEditOrgSettings(): boolean {
  const { role } = useMyOrgRole();
  return canEditOrgSettings(role);
}
