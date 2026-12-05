import { useQuery } from "@tanstack/react-query";

import { organizationQueries } from "@/shared/services/organization.service";

/** Org branding envelope, shared by every logo consumer (one cache entry). */
export function useOrganizationBranding(enabled: boolean) {
  return useQuery({ ...organizationQueries.branding(), enabled });
}
