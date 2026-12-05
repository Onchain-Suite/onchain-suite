/**
 * Responses of the Next.js org routes (`/api/v1/organization*`) that proxy
 * the backend. Field names follow docs/backend.md.
 */

/**
 * `/api/v1/organization/branding` envelope, kept whole in the query cache:
 * `readBrandingData` reads `data`, and the logo upload merges into it.
 * `success: false` (with `status` when the request itself failed) means the
 * read failed or the org has no branding, so callers fall back to defaults.
 */
export interface BrandingEnvelope {
  success: boolean;
  status?: number;
  data?: Record<string, unknown>;
}

/** `/api/v1/organization`, unwrapped. Only `status` is read today. */
export interface OrganizationSummary {
  /** Billing/account state, e.g. "active", "trial", "suspended". */
  status?: string;
  [key: string]: unknown;
}
