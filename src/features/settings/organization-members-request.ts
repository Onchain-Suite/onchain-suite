import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import {
  INVITE_RATE_LIMIT_MESSAGE,
  OrganizationMembersError,
} from "@/settings/utils/organization-members-error";
import { extractData } from "@/settings/utils/organization-members-normalize";

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

export const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string | null
): Promise<T> => {
  const resolvedOrgId = orgId === null ? null : pickOrgId(orgId);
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
    const status = err.response?.status ?? null;
    const data = err.response?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const backendMessage = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : undefined;
    const message =
      status === 429
        ? INVITE_RATE_LIMIT_MESSAGE
        : typeof backendMessage === "string" && backendMessage.length > 0
          ? backendMessage
          : (err.message ?? "Organization members request failed");
    const limitKey =
      isJsonObject(data) && typeof data.limitKey === "string"
        ? data.limitKey
        : isJsonObject(nestedError) && typeof nestedError.limitKey === "string"
          ? nestedError.limitKey
          : null;
    throw new OrganizationMembersError(String(message), status, e, limitKey);
  }
};
