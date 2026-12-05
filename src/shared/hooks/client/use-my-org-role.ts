"use client";

import { useQuery } from "@tanstack/react-query";

import {
  type MyOrgRole,
  organizationListQueries,
  organizationListSelectors,
} from "@/services/organization-list.service";
import { getSelectedOrganizationId } from "@/lib/utils";

export type OrgRole = MyOrgRole;

export interface UseMyOrgRoleResult {
  role: OrgRole | null;
  loading: boolean;
}

/**
 * The current user's role in the selected organization, from
 * `GET /organization/list` (each org row carries the caller's `role`).
 * `null` while loading, on error, or when no org is selected - callers gating
 * owner-only UI should treat `null` as "not owner" so restricted surfaces
 * never flash for members. Enforcement lives in the backend
 * (billing is OWNER-guarded); this hook is cosmetic gating only.
 */
export function useMyOrgRole(): UseMyOrgRoleResult {
  const orgId = getSelectedOrganizationId();
  const { data, isPending } = useQuery({
    ...organizationListQueries.list(),
    enabled: Boolean(orgId),
    select: organizationListSelectors.roleIn(orgId),
  });
  return { role: data ?? null, loading: Boolean(orgId) && isPending };
}
