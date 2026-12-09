"use client";

import { isJsonObject } from "@/lib/utils";

/**
 * Transactional layouts (`/emails/layouts`, draft T3 in
 * migration/transactional-api-draft.md): shared HTML around a template's HTML
 * part. Not served yet; the Templates tab probes the list and shows layouts
 * only once it answers.
 */
import type { EmailLayout, SaveLayoutInput } from "./contracts";
import { developerRequest } from "@/integrations";

export type { EmailLayout, SaveLayoutInput } from "./contracts/layouts";

const asString = (v: unknown): string => (typeof v === "string" ? v : "");

export const normalizeLayout = (raw: unknown): EmailLayout | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  if (!id) return null;
  return {
    id,
    name: asString(raw.name) || id,
    html: asString(raw.html),
    used_by:
      typeof raw.used_by === "number" && raw.used_by > 0
        ? Math.floor(raw.used_by)
        : 0,
    created_at: asString(raw.created_at),
    updated_at: asString(raw.updated_at) || asString(raw.created_at),
  };
};

const rowsOf = (root: unknown): unknown[] =>
  Array.isArray(root)
    ? root
    : isJsonObject(root) && Array.isArray(root.data)
      ? root.data
      : [];

const one = (root: unknown): EmailLayout => {
  const layout = normalizeLayout(root);
  if (!layout) throw new Error("The server returned no layout.");
  return layout;
};

export const layoutsService = {
  async list(orgId?: string, signal?: AbortSignal): Promise<EmailLayout[]> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: "/emails/layouts", signal },
      orgId
    );
    return rowsOf(root)
      .map(normalizeLayout)
      .filter((l): l is EmailLayout => l !== null);
  },

  async create(input: SaveLayoutInput, orgId?: string): Promise<EmailLayout> {
    return one(
      await developerRequest<unknown>(
        { method: "POST", url: "/emails/layouts", data: input },
        orgId
      )
    );
  },

  async update(
    id: string,
    input: Partial<SaveLayoutInput>,
    orgId?: string
  ): Promise<EmailLayout> {
    return one(
      await developerRequest<unknown>(
        {
          method: "PATCH",
          url: `/emails/layouts/${encodeURIComponent(id)}`,
          data: input,
        },
        orgId
      )
    );
  },

  async remove(id: string, orgId?: string): Promise<void> {
    await developerRequest<unknown>(
      { method: "DELETE", url: `/emails/layouts/${encodeURIComponent(id)}` },
      orgId
    );
  },
};
