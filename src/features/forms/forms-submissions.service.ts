import { isJsonObject } from "@/lib/utils";

import type {
  FormSubmission,
  SubmissionsPage,
  SubmissionsPageParams,
} from "./contracts";
import { extractData, extractItems, request } from "./forms-http";

// Field keys that represent a reachable channel (vs a plain profile field), so
// we can derive the submission's channel chips when the backend doesn't send an
// explicit `channels` array.
const CHANNEL_FIELD_KEYS = new Set([
  "email",
  "x",
  "twitter",
  "farcaster",
  "telegram",
  "discord",
]);

/**
 * Normalize one raw submission row into `FormSubmission`. The backend contract
 * (forms-endpoints.md #7) returns `{ values, walletVerified }`; older/assumed
 * shapes used `{ data, verified, channels }`. Accept either, and derive
 * `channels` from the captured field keys when absent.
 */
export const normalizeSubmission = (
  raw: unknown,
  fallbackFormId: string
): FormSubmission | null => {
  if (!isJsonObject(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id : null;
  if (!id) return null;

  const values = isJsonObject(raw.values)
    ? (raw.values as Record<string, unknown>)
    : isJsonObject(raw.data)
      ? (raw.data as Record<string, unknown>)
      : {};

  const verified =
    typeof raw.walletVerified === "boolean"
      ? raw.walletVerified
      : typeof raw.verified === "boolean"
        ? raw.verified
        : false;

  const channels = Array.isArray(raw.channels)
    ? raw.channels.filter((c): c is string => typeof c === "string")
    : Object.keys(values).filter((k) =>
        CHANNEL_FIELD_KEYS.has(k.toLowerCase())
      );

  return {
    id,
    formId: typeof raw.formId === "string" ? raw.formId : fallbackFormId,
    walletAddress:
      typeof raw.walletAddress === "string" ? raw.walletAddress : null,
    data: values,
    channels,
    verified,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : "",
  };
};

export const formsSubmissionsService = {
  /** Paginated submissions for the Submissions tab. */
  listSubmissions(
    id: string,
    { page = 1, limit = 25 }: SubmissionsPageParams = {},
    orgId?: string
  ) {
    return request<unknown>(
      {
        method: "GET",
        url: `/forms/${id}/submissions`,
        params: { page, limit },
      },
      orgId
    ).then((payload): SubmissionsPage => {
      const items = extractItems<unknown>(payload)
        .map((raw) => normalizeSubmission(raw, id))
        .filter((s): s is FormSubmission => s !== null);
      const root = extractData<unknown>(payload);
      const total =
        isJsonObject(root) && typeof root.total === "number"
          ? root.total
          : items.length;
      return { items, total, page, limit };
    });
  },

  /**
   * Export all submissions as a CSV blob. Goes through the authed client so the
   * `x-org-id` header is attached - a plain `<a href>` download can't send it,
   * which is why the old link-based export came back empty / unauthorized.
   */
  exportSubmissionsCsv(id: string, orgId?: string) {
    return request<Blob>(
      {
        method: "GET",
        url: `/forms/${id}/submissions/export.csv`,
        responseType: "blob",
      },
      orgId
    );
  },
};
