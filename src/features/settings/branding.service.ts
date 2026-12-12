import { apiClient } from "@/lib/api-client";

/** Request headers for an org-scoped call (`x-org-id`), when an org is set. */
export type BrandingRequestHeaders = Record<string, string> | undefined;

/** Writes for `PUT /organization/branding/*` (reads live in `account.queries`). */
export const brandingService = {
  /** Set the org's primary accent colour; `brandColor` is a `#rrggbb` string. */
  updateBrandColor: (brandColor: string, headers: BrandingRequestHeaders) =>
    apiClient.put("/organization/branding/colors", { brandColor }, { headers }),
};
