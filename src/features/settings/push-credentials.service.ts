"use client";

import { queryOptions } from "@tanstack/react-query";
import type { AxiosError, AxiosRequestConfig } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  ApnsInput,
  FcmInput,
  PushCredential,
  PushProvider,
} from "@/settings/types/push-credentials";
import {
  asString,
  extractData,
  normalizeList,
} from "@/settings/utils/push-credentials-normalize";

export type {
  ApnsConfig,
  ApnsInput,
  FcmConfig,
  FcmInput,
  PushCredential,
  PushProvider,
} from "@/settings/types/push-credentials";
export { explainPushError } from "@/settings/utils/push-credentials-explain";

/**
 * Mobile app push credentials (APNs / FCM) for a workspace.
 *
 * OWNER/ADMIN only (the backend enforces it; the UI hides the card for other
 * roles). No secret is ever returned - the server holds the key and gives back
 * a `fingerprint` so the customer can tell which key is installed.
 *
 * Both PUTs verify the credential with Apple/Google before responding, so a
 * `200` can carry `verified: false` (saved, but the credential is bad) - that
 * is a saved-but-not-working state, NOT a request error. Callers must branch on
 * `verified` and surface `lastError`.
 */

const pickOrgId = (orgId?: string) =>
  orgId ?? getSelectedOrganizationId() ?? null;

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
    const nestedError =
      isJsonObject(data) && isJsonObject(data.error) ? data.error : undefined;
    const message = isJsonObject(nestedError)
      ? nestedError.message
      : isJsonObject(data)
        ? data.message
        : typeof data === "string"
          ? data
          : (err.message ?? "Push credentials request failed");
    throw new Error(String(message), { cause: e });
  }
};

export const pushCredentialsService = {
  /** `GET /organization/push-credentials` - OWNER/ADMIN. */
  async list(orgId?: string): Promise<PushCredential[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/organization/push-credentials" },
      orgId
    );
    return normalizeList(payload);
  },

  /** `PUT /organization/push-credentials/apns`. 200 can carry verified:false. */
  async updateApns(body: ApnsInput, orgId?: string): Promise<PushCredential> {
    const payload = await request<unknown>(
      { method: "PUT", url: "/organization/push-credentials/apns", data: body },
      orgId
    );
    const [cred] = normalizeList(payload);
    return (
      cred ?? {
        provider: "apns",
        config: {
          keyId: body.keyId,
          teamId: body.teamId,
          bundleId: body.bundleId,
          sandbox: body.sandbox,
        },
        fingerprint: "",
        verified: false,
        verifiedAt: null,
        lastError: null,
        updatedAt: "",
      }
    );
  },

  /** `PUT /organization/push-credentials/fcm`. Body is the service-account JSON. */
  async updateFcm(
    serviceAccount: FcmInput,
    orgId?: string
  ): Promise<PushCredential> {
    const payload = await request<unknown>(
      {
        method: "PUT",
        url: "/organization/push-credentials/fcm",
        data: serviceAccount,
      },
      orgId
    );
    const [cred] = normalizeList(payload);
    return (
      cred ?? {
        provider: "fcm",
        config: {
          projectId: asString(serviceAccount.project_id),
          clientEmail: asString(serviceAccount.client_email),
        },
        fingerprint: "",
        verified: false,
        verifiedAt: null,
        lastError: null,
        updatedAt: "",
      }
    );
  },

  /** `DELETE /organization/push-credentials/:provider`. */
  async remove(provider: PushProvider, orgId?: string): Promise<void> {
    await request<unknown>(
      { method: "DELETE", url: `/organization/push-credentials/${provider}` },
      orgId
    );
  },
};

export const pushCredentialsKeys = {
  list: (orgId: string | null) =>
    ["organization", "push-credentials", orgId] as const,
};

/**
 * One endpoint, one key: the credentials card, the setup checklist and the
 * readiness hooks share this entry, so saving a credential in Settings shows
 * everywhere at once. Pass `enabled` where the caller lacks OWNER/ADMIN.
 */
export const pushCredentialsQueries = {
  list: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: pushCredentialsKeys.list(orgId),
      retry: false,
      queryFn: () => pushCredentialsService.list(orgId ?? undefined),
    });
  },
};
