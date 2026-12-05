import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

export const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

/** Headers every audience call carries: the org scope and silent-error flag. */
export const orgHeaders = (orgId?: string) => {
  const resolvedOrgId = pickOrgId(orgId);
  return {
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };
};

export const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string
): Promise<T> => {
  const headers = {
    ...(config.headers ?? {}),
    ...orgHeaders(orgId),
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return extractData<T>(res.data);
  } catch (e) {
    const err = e as AxiosError<unknown>;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Audience request failed");
    // Keep the HTTP status and the backend domain `code` on the Error. Flattening
    // to the message string alone threw both away, so the import UI could not
    // tell a 402 (payment), 409 (contact limit), 400 (bad list) or 5xx apart and
    // collapsed every failure to one generic toast. Callers branch on these.
    const code =
      isJsonObject(nestedError) && typeof nestedError.code === "string"
        ? nestedError.code
        : isJsonObject(data) && typeof data.code === "string"
          ? data.code
          : undefined;
    const error = new Error(String(message), { cause: e }) as Error & {
      status?: number;
      code?: string;
    };
    error.status = err.response?.status;
    error.code = code;
    throw error;
  }
};

/** GET a file as a Blob (CSV / PDF downloads), org-scoped, errors bubble raw. */
export const requestBlob = async (url: string, orgId?: string) => {
  const res = await apiClient.request<Blob>({
    method: "GET",
    url,
    responseType: "blob",
    headers: orgHeaders(orgId),
  });
  return res.data;
};

/**
 * A GET on a collection that 404s means the resource doesn't exist yet for this
 * org (a brand-new / empty workspace), not that the request failed. The list
 * callers treat that as "no data" (empty result) so the UI shows the empty
 * state - "No contacts yet" - rather than an error banner. Real failures (5xx,
 * network, auth) keep their thrown error so the error state still surfaces them;
 * we never mask a genuine backend outage as "nothing here".
 */
export const isNoDataError = (error: unknown): boolean => {
  const cause = (error as { cause?: unknown } | null)?.cause;
  return (cause as AxiosError | undefined)?.response?.status === 404;
};

export const extractItems = <T>(payload: unknown): T[] => {
  const root = extractData<unknown>(payload);
  if (Array.isArray(root)) return root as T[];
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items as T[];
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data as T[];
  return [];
};
