"use client";

import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId } from "@/lib/utils";

import type {
  ProjectSettingsFormData,
  SupportedChain,
} from "@/settings/types/project-settings";
import { extractErrorMessage } from "@/settings/utils/project-settings-errors";
import {
  normalizeLegacyOrganization,
  normalizeProjectSettings,
  normalizeSupportedChains,
  pickString,
} from "@/settings/utils/project-settings-normalize";
import { toSavePayload } from "@/settings/utils/project-settings-payload";

export type {
  ProjectSettingsAddressRow,
  ProjectSettingsFormData,
  SupportedChain,
} from "@/settings/types/project-settings";
export { normalizeProjectSettings } from "@/settings/utils/project-settings-normalize";
export { toSavePayload } from "@/settings/utils/project-settings-payload";
export type { RevenueEventSetting } from "@/settings/utils/project-value";

const getHeaders = (organizationId?: string) => {
  const orgId = organizationId ?? getSelectedOrganizationId() ?? null;
  return {
    ...(orgId ? { "x-org-id": orgId } : {}),
    "x-onchain-silent-error": "1",
  };
};

export const projectSettingsService = {
  async getSupportedChains(organizationId?: string): Promise<SupportedChain[]> {
    const response = await apiClient.get(
      "/organization/project-settings/supported-chains",
      { headers: getHeaders(organizationId) }
    );
    return normalizeSupportedChains(response.data);
  },

  async getProjectSettings(
    organizationId?: string,
    opts?: { silent?: boolean }
  ) {
    // Callers that fail soft (e.g. the email footer auto-populate) pass
    // `silent` so a transient 4xx/5xx doesn't spam the console.
    const headers = {
      ...getHeaders(organizationId),
      ...(opts?.silent ? { "x-onchain-silent-error": "1" } : {}),
    };
    try {
      const response = await apiClient.get("/organization/project-settings", {
        headers,
      });
      return normalizeProjectSettings(response.data);
    } catch (error) {
      try {
        const fallback = await apiClient.get("/organization", {
          headers,
        });
        return normalizeLegacyOrganization(fallback.data);
      } catch {
        throw new Error(
          extractErrorMessage(error, "Failed to load project settings")
        );
      }
    }
  },

  async saveProjectSettings(
    values: ProjectSettingsFormData,
    organizationId?: string
  ) {
    try {
      const payload = toSavePayload(values);
      const response = await apiClient.put(
        "/organization/project-settings",
        payload,
        {
          headers: getHeaders(organizationId),
        }
      );
      const normalized = normalizeProjectSettings(response.data);
      return {
        ...values,
        ...normalized,
        name: normalized.name || pickString(values.name),
        email: normalized.email || pickString(values.email),
      } satisfies ProjectSettingsFormData;
    } catch (error) {
      throw new Error(
        extractErrorMessage(error, "Failed to update project settings"),
        {
          cause: error,
        }
      );
    }
  },

  /**
   * Flip just the "reveal contact emails" flag. The backend merges project
   * settings, so a partial PUT leaves every other field untouched.
   */
  async setRevealContactEmails(value: boolean, organizationId?: string) {
    const response = await apiClient.put(
      "/organization/project-settings",
      { revealContactEmails: value },
      { headers: getHeaders(organizationId) }
    );
    return normalizeProjectSettings(response.data);
  },
};

/** Org the request is made for: the explicit id, else the selected-org cookie. */
const resolveOrgId = (orgId?: string | null) =>
  orgId ?? getSelectedOrganizationId() ?? null;

export const projectSettingsKeys = {
  all: ["project-settings"] as const,
  detail: (orgId: string | null) =>
    [...projectSettingsKeys.all, "detail", orgId] as const,
  supportedChains: (orgId: string | null) =>
    [...projectSettingsKeys.all, "supported-chains", orgId] as const,
};

/**
 * One endpoint, one key: every reader of `GET /organization/project-settings`
 * (and its supported-chains sibling) uses these, so the request fires once per
 * page. Derive views with `select`; write with
 * `setQueryData(projectSettingsQueries.detail(orgId).queryKey, saved)`.
 * Pass `enabled: Boolean(orgId)` where the org id may not be known yet.
 */
export const projectSettingsSelectors = {
  hasContracts: (settings: ProjectSettingsFormData) =>
    settings.contractAddresses.length > 0,
  revealContactEmails: (settings: ProjectSettingsFormData) =>
    settings.revealContactEmails ?? true,
};

export const projectSettingsQueries = {
  detail: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: projectSettingsKeys.detail(orgId),
      // The service falls back to the legacy org endpoint, so no retry.
      retry: false,
      queryFn: () =>
        projectSettingsService.getProjectSettings(orgId ?? undefined),
    });
  },
  supportedChains: (organizationId?: string | null) => {
    const orgId = resolveOrgId(organizationId);
    return queryOptions({
      queryKey: projectSettingsKeys.supportedChains(orgId),
      retry: false,
      staleTime: 30 * 60 * 1000,
      queryFn: () =>
        projectSettingsService.getSupportedChains(orgId ?? undefined),
    });
  },
};
