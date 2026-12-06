import { queryOptions } from "@tanstack/react-query";

import type {
  BrandingEnvelope,
  OrganizationSummary,
} from "@/types/organization";

export type {
  BrandingEnvelope,
  OrganizationSummary,
} from "@/types/organization";

export const BRANDING_URL = "/api/v1/organization/branding";
export const ORGANIZATION_URL = "/api/v1/organization";

/**
 * Never throws: a failed read resolves to `{ success: false }` so the logo
 * falls back to the platform default instead of erroring.
 */
export async function fetchBranding(): Promise<BrandingEnvelope> {
  const res = await fetch(BRANDING_URL);
  if (!res.ok) return { success: false, status: res.status };
  try {
    return (await res.json()) as BrandingEnvelope;
  } catch {
    return { success: false };
  }
}

export async function fetchOrganization(): Promise<OrganizationSummary> {
  const res = await fetch(ORGANIZATION_URL);
  if (!res.ok) throw new Error("Failed to fetch organization");
  const json = (await res.json()) as
    { data?: OrganizationSummary } | OrganizationSummary;
  return (
    json && typeof json === "object" && "data" in json && json.data
      ? json.data
      : json
  ) as OrganizationSummary;
}

export const organizationKeys = {
  all: ["organization"] as const,
  branding: () => [...organizationKeys.all, "branding"] as const,
  summary: () => [...organizationKeys.all, "summary"] as const,
  detail: (orgId: string | null) =>
    [...organizationKeys.all, "detail", orgId] as const,
};

/**
 * Query definitions: pass to `useQuery`, `prefetchQuery`, or read
 * `.queryKey` for `setQueryData` / `invalidateQueries` (typed by queryFn).
 */
export const organizationQueries = {
  /** Never errors; `retry: false` because a miss means "use the default logo". */
  branding: () =>
    queryOptions({
      queryKey: organizationKeys.branding(),
      queryFn: fetchBranding,
      retry: false,
    }),
  summary: () =>
    queryOptions({
      queryKey: organizationKeys.summary(),
      queryFn: fetchOrganization,
    }),
};
