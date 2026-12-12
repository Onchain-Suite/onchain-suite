import type { AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import {
  INVITE_RATE_LIMIT_MESSAGE,
  OrganizationMembersError,
} from "@/settings/utils/organization-members-error";
import {
  errorStatus,
  extractErrorMessage,
  unwrapEnvelope,
} from "@/settings/utils/service-http";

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
    return unwrapEnvelope<T>(res.data);
  } catch (e) {
    const status = errorStatus(e);
    const data = (e as { response?: { data?: unknown } } | null)?.response
      ?.data;
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message =
      status === 429
        ? INVITE_RATE_LIMIT_MESSAGE
        : extractErrorMessage(e, "Organization members request failed");
    const limitKey =
      isJsonObject(data) && typeof data.limitKey === "string"
        ? data.limitKey
        : isJsonObject(nestedError) && typeof nestedError.limitKey === "string"
          ? nestedError.limitKey
          : null;
    throw new OrganizationMembersError(message, status, e, limitKey);
  }
};
