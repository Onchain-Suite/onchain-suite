"use client";

import { isJsonObject } from "@/lib/utils";

/**
 * Chain triggers (`/emails/triggers`, draft T7 in
 * migration/transactional-api-draft.md): send a published template when an
 * indexed contract emits an event for a linked wallet. Not served yet; the
 * Triggers tab probes the list and offers triggers only once it answers.
 */
import type {
  ChainTrigger,
  CreateTriggerInput,
  SimulateTriggerInput,
  SimulateTriggerResult,
} from "./contracts";
import { developerRequest } from "@/integrations";

export type {
  ChainTrigger,
  CreateTriggerInput,
  SimulateTriggerInput,
} from "./contracts/triggers";

const asString = (v: unknown): string => (typeof v === "string" ? v : "");
const asNullable = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0
    ? v
    : typeof v === "number"
      ? String(v)
      : null;

export const normalizeTrigger = (raw: unknown): ChainTrigger | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  const templateId = asString(raw.template_id);
  if (!id || !templateId) return null;
  return {
    id,
    template_id: templateId,
    contract_id: asString(raw.contract_id),
    contract_name: asString(raw.contract_name) || asString(raw.contract_id),
    chain: asString(raw.chain),
    event: asString(raw.event),
    min_amount: asNullable(raw.min_amount),
    token: asNullable(raw.token),
    active: raw.active !== false,
    created_at: asString(raw.created_at),
  };
};

const one = (root: unknown): ChainTrigger => {
  const t = normalizeTrigger(root);
  if (!t) throw new Error("The server returned no trigger.");
  return t;
};

const url = (id: string) => `/emails/triggers/${encodeURIComponent(id)}`;

export const triggersService = {
  async list(orgId?: string, signal?: AbortSignal): Promise<ChainTrigger[]> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: "/emails/triggers", signal },
      orgId
    );
    const rows = Array.isArray(root)
      ? root
      : isJsonObject(root) && Array.isArray(root.data)
        ? root.data
        : [];
    return rows
      .map(normalizeTrigger)
      .filter((t): t is ChainTrigger => t !== null);
  },

  async create(input: CreateTriggerInput, orgId?: string) {
    return one(
      await developerRequest<unknown>(
        { method: "POST", url: "/emails/triggers", data: input },
        orgId
      )
    );
  },

  async setActive(id: string, active: boolean, orgId?: string) {
    return one(
      await developerRequest<unknown>(
        { method: "PATCH", url: url(id), data: { active } },
        orgId
      )
    );
  },

  async remove(id: string, orgId?: string): Promise<void> {
    await developerRequest<unknown>({ method: "DELETE", url: url(id) }, orgId);
  },

  async simulate(
    id: string,
    input: SimulateTriggerInput,
    orgId?: string
  ): Promise<SimulateTriggerResult> {
    const root = await developerRequest<unknown>(
      { method: "POST", url: `${url(id)}/simulate`, data: input },
      orgId
    );
    const ids =
      isJsonObject(root) && Array.isArray(root.ids)
        ? root.ids.filter((x): x is string => typeof x === "string")
        : [];
    return { ids };
  },
};
