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
  SimulatorAddresses,
  UpdateEmailSettingsInput,
} from "./contracts";
import { clampRetention } from "./utils/settings";
import { developerRequest } from "@/integrations";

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
    // Draft T5: kept absent until the backend sends them, so the page can
    // tell "off" from "not available yet".
    ...(typeof obj.track_opens_clicks === "boolean"
      ? { track_opens_clicks: obj.track_opens_clicks }
      : {}),
    ...(typeof obj.sandbox === "boolean" ? { sandbox: obj.sandbox } : {}),
  };
};

const SIMULATOR_KEYS = [
  "delivered",
  "bounced",
  "complained",
  "suppressed",
] as const;

/** `GET /emails/simulator` (draft T6); null when any address is missing. */
export const normalizeSimulator = (raw: unknown): SimulatorAddresses | null => {
  if (!isJsonObject(raw)) return null;
  const out: Partial<SimulatorAddresses> = {};
  for (const k of SIMULATOR_KEYS) {
    const v = raw[k];
    if (typeof v !== "string" || !v.includes("@")) return null;
    out[k] = v;
  }
  return out as SimulatorAddresses;
};

export const emailSettingsService = {
  async get(orgId?: string, signal?: AbortSignal): Promise<EmailSettings> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: "/emails/settings", signal },
      orgId
    );
    return normalizeSettings(root);
  },

  async simulator(
    orgId?: string,
    signal?: AbortSignal
  ): Promise<SimulatorAddresses | null> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: "/emails/simulator", signal },
      orgId
    );
    return normalizeSimulator(root);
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
