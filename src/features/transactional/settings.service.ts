"use client";

import { isJsonObject } from "@/lib/utils";

/**
 * Transactional email settings (`/emails/settings`): how long bodies and log
 * rows are kept. Contract: the "Full transactional email on staging" brief,
 * NEW 4 (2 Dec 2026). Out-of-range or missing values read as the defaults,
 * so the form always holds something it can save.
 */
import type {
  EmailSettings,
  UpdateEmailSettingsInput,
} from "./contracts/settings";
import { clampRetention } from "./utils/settings";
import { developerRequest } from "@/features/integrations/developer.service";

export type {
  EmailSettings,
  UpdateEmailSettingsInput,
} from "./contracts/settings";

export const normalizeSettings = (raw: unknown): EmailSettings => {
  const obj = isJsonObject(raw) ? raw : {};
  return {
    body_retention_days: clampRetention(
      "body_retention_days",
      obj.body_retention_days
    ),
    log_retention_days: clampRetention(
      "log_retention_days",
      obj.log_retention_days
    ),
  };
};

export const emailSettingsService = {
  async get(orgId?: string, signal?: AbortSignal): Promise<EmailSettings> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: "/emails/settings", signal },
      orgId
    );
    return normalizeSettings(root);
  },

  async update(
    input: UpdateEmailSettingsInput,
    orgId?: string
  ): Promise<EmailSettings> {
    const root = await developerRequest<unknown>(
      { method: "PATCH", url: "/emails/settings", data: input },
      orgId
    );
    return normalizeSettings(root);
  },
};
