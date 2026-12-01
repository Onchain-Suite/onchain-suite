"use client";

import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  FrequencyCapSettings,
  UpdateFrequencyCapBody,
} from "@/features/settings/contracts/frequency-cap";
import { readFrequencyCap } from "@/features/settings/utils/frequency-cap";

export type {
  FrequencyCapSettings,
  UpdateFrequencyCapBody,
} from "@/features/settings/contracts/frequency-cap";

/**
 * Typed service for two org-wide messaging settings, both stored in
 * `Organization.metadata` (same pattern as the holdout policy):
 * - AI settings   - who may ask Intelligence, and whether it uses AI.
 * - Message limit - at most N marketing messages per contact every D days,
 *   enforced across every journey.
 *
 * Mirrors `GET/PUT /organization/settings/ai` and `.../settings/frequency-cap`.
 * The older `.../settings/frequency` (`maxPerWeek`, `minHoursBetween`) was
 * never enforced by anything, and is no longer read.
 */

export interface AiSettings {
  enabled: boolean;
  who: "everyone" | "admins";
}

export interface UpdateAiSettingsBody {
  enabled?: boolean;
  who?: "everyone" | "admins";
}

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

const extractData = <T>(payload: unknown): T =>
  isJsonObject(payload) && "data" in payload
    ? (payload.data as T)
    : (payload as T);

const request = async <T>(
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
    const data = err.response?.data;
    const nested =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nested)
      ? nested.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Settings request failed");
    throw new Error(String(message), { cause: e });
  }
};

/** The request failed with a 404: an older backend without the route. */
const isNotFound = (e: unknown): boolean => {
  const cause =
    e instanceof Error ? (e.cause as AxiosError | undefined) : undefined;
  return cause?.response?.status === 404;
};

const normalizeAi = (payload: unknown): AiSettings => {
  const obj = isJsonObject(extractData<unknown>(payload))
    ? (extractData<unknown>(payload) as Record<string, unknown>)
    : {};
  return {
    enabled: obj.enabled !== false,
    who: obj.who === "admins" ? "admins" : "everyone",
  };
};

export const messagingSettingsService = {
  /** `GET /organization/settings/ai` - any org role. */
  getAi: async (orgId?: string): Promise<AiSettings> =>
    normalizeAi(
      await request<unknown>(
        { method: "GET", url: "/organization/settings/ai" },
        orgId
      )
    ),

  /** `PUT /organization/settings/ai` - OWNER/ADMIN. */
  updateAi: async (
    body: UpdateAiSettingsBody,
    orgId?: string
  ): Promise<AiSettings> =>
    normalizeAi(
      await request<unknown>(
        { method: "PUT", url: "/organization/settings/ai", data: body },
        orgId
      )
    ),

  /**
   * `GET /organization/settings/frequency-cap` - any org role. Null on a
   * backend that does not serve it yet, so the card can hide itself.
   */
  getFrequencyCap: async (
    orgId?: string
  ): Promise<FrequencyCapSettings | null> => {
    try {
      return readFrequencyCap(
        await request<unknown>(
          { method: "GET", url: "/organization/settings/frequency-cap" },
          orgId
        )
      );
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  },

  /** `PUT /organization/settings/frequency-cap` - OWNER/ADMIN. */
  updateFrequencyCap: async (
    body: UpdateFrequencyCapBody,
    orgId?: string
  ): Promise<FrequencyCapSettings> =>
    readFrequencyCap(
      await request<unknown>(
        {
          method: "PUT",
          url: "/organization/settings/frequency-cap",
          data: body,
        },
        orgId
      )
    ),
};
