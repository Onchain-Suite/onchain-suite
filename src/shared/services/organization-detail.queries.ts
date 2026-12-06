import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";
import { isJsonObject } from "@/lib/utils";

import { organizationKeys } from "./organization.service";

export type OrganizationDetail = Record<string, unknown>;

/**
 * `GET /organization` through the API client for one org (`x-org-id`): the raw
 * record, where the timezone lives. A different transport from
 * `fetchOrganization` (the Next proxy), so it keeps its own key. Kept apart
 * from `organization.service.ts` so the logo and banner readers of that file
 * do not pull the axios client.
 */
export async function fetchOrganizationDetail(
  organizationId: string
): Promise<OrganizationDetail> {
  const res = await apiClient.get("/organization", {
    headers: { "x-org-id": organizationId },
  });
  const payload: unknown = res.data;
  const root =
    isJsonObject(payload) && "data" in payload ? payload.data : payload;
  return isJsonObject(root) ? (root as OrganizationDetail) : {};
}

export const organizationDetailQueries = {
  /** Gate with `enabled` on the org id; the id is required to fetch. */
  detail: (orgId: string | null) =>
    queryOptions({
      queryKey: organizationKeys.detail(orgId),
      queryFn: () => fetchOrganizationDetail(orgId as string),
      retry: false,
      staleTime: 60_000,
    }),
};
