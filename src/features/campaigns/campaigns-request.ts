import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import { withApiErrorFields } from "./utils/launch-errors";

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

export const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string
): Promise<T> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return extractData<T>(res.data);
  } catch (e) {
    const err = e as AxiosError<unknown>;
    const status = err.response?.status;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : (err.message ?? "Campaigns request failed");
    // Carry the structured fields through. Flattening to a string lost the
    // error code, so callers could not tell SENDER_NOT_VERIFIED (actionable -
    // send them to domain verification) from any other launch failure.
    throw withApiErrorFields(
      new Error(
        status ? `[HTTP ${status}] ${String(message)}` : String(message),
        { cause: e }
      ),
      {
        code: isJsonObject(nestedError)
          ? typeof nestedError.code === "string"
            ? nestedError.code
            : undefined
          : undefined,
        details: isJsonObject(nestedError) ? nestedError.details : undefined,
      }
    );
  }
};

/**
 * A GET on a collection that 404s means the resource doesn't exist yet for this
 * org (a brand-new / empty workspace), not that the request failed. The list
 * callers treat that as "no data" (empty list) so the UI shows the empty state
 * - "No campaigns yet" - rather than an error banner. Real failures (5xx,
 * network, auth) keep their thrown error so the error state still surfaces them;
 * we never mask a genuine backend outage as "nothing here".
 */
export const isNoDataError = (error: unknown): boolean => {
  const cause = (error as { cause?: unknown } | null)?.cause;
  return (cause as AxiosError | undefined)?.response?.status === 404;
};

export const extractList = (payload: unknown): unknown[] => {
  const root =
    isJsonObject(payload) && "data" in payload
      ? (payload.data ?? payload)
      : payload;
  if (Array.isArray(root)) return root;
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items;
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data;
  return [];
};
