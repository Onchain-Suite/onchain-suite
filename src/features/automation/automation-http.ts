import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import { withApiErrorFields } from "./utils/builder-issues";

/** Internal transport shared by the automation-*.service.ts family files. */

export const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

/**
 * `extractData` for a paged list. The backend's response interceptor hoists a
 * handler's pagination `meta` out of `data` to the envelope's top level
 * (`{ success, data: { items }, meta }`), so unwrapping `data` alone drops
 * the page count and the entries filter echo (`meta.filters`). Put it back.
 */
export const extractPaged = <T>(payload: unknown): T => {
  if (!isJsonObject(payload) || !("data" in payload)) return payload as T;
  const data = isJsonObject(payload.data)
    ? payload.data
    : { items: payload.data };
  return (
    "meta" in payload && payload.meta !== undefined
      ? { ...data, meta: payload.meta }
      : data
  ) as T;
};

interface RequestOptions {
  keepMeta?: boolean;
}

export const request = async <T>(
  config: AxiosRequestConfig,
  orgId?: string,
  { keepMeta = false }: RequestOptions = {}
): Promise<T> => {
  const resolvedOrgId = pickOrgId(orgId);
  const headers = {
    ...(config.headers ?? {}),
    ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
    "x-onchain-silent-error": "1",
  };

  try {
    const res = await apiClient.request<T>({ ...config, headers });
    return keepMeta ? extractPaged<T>(res.data) : extractData<T>(res.data);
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
          : (err.message ?? "Automations request failed");
    // Keep the structured payload on the Error. Flattening to a string threw
    // away `code` and the `errors[]`/`warnings[]` the builder returns with
    // AUTOMATION_BUILDER_INVALID - which is why a rejected graph could only be
    // reported as "Automation builder graph is invalid", with no way to tell
    // the user WHICH step was wrong.
    throw withApiErrorFields(new Error(String(message), { cause: e }), {
      code:
        isJsonObject(nestedError) && typeof nestedError.code === "string"
          ? nestedError.code
          : isJsonObject(data) && typeof data.code === "string"
            ? data.code
            : undefined,
      details: isJsonObject(nestedError) ? nestedError.details : undefined,
      body: data,
    });
  }
};
