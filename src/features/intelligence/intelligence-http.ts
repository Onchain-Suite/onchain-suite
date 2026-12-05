import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

/** Internal transport shared by the intelligence-*.service.ts family files. */

export const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

/** One request, returning the whole `{ success, data, meta }` envelope. */
export const requestEnvelope = async (
  config: AxiosRequestConfig,
  orgId?: string
): Promise<unknown> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };
  try {
    const res = await apiClient.request<unknown>({ ...config, headers });
    return res.data;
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
          : (err.message ?? "Intelligence request failed");
    throw new Error(String(message), { cause: e });
  }
};

export const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string
): Promise<T> => extractData<T>(await requestEnvelope(config, orgId));
