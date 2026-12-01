import type { AxiosError } from "axios";

import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  ContactFieldDefinition,
  ContactFieldOption,
  ContactFieldType,
} from "./contracts/contact-fields";

export type {
  ContactFieldDefinition,
  ContactFieldOption,
  ContactFieldType,
} from "./contracts/contact-fields";

const FIELD_TYPES: readonly ContactFieldType[] = [
  "text",
  "number",
  "boolean",
  "date",
  "enum",
];

const asFieldType = (value: unknown): ContactFieldType => {
  const type = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (FIELD_TYPES as readonly string[]).includes(type)
    ? (type as ContactFieldType)
    : "text";
};

const asOption = (raw: unknown): ContactFieldOption | null => {
  if (typeof raw === "string") {
    const value = raw.trim();
    return value ? { value, label: value } : null;
  }
  if (!isJsonObject(raw) || typeof raw.value !== "string") return null;
  const value = raw.value.trim();
  if (!value) return null;
  const label = typeof raw.label === "string" && raw.label.trim();
  return { value, label: label || value };
};

/**
 * Normalise the response (envelope or bare) into definitions. Exported for
 * the test; an unreadable entry is skipped, never thrown on.
 */
export const parseContactFields = (
  payload: unknown
): ContactFieldDefinition[] => {
  const root =
    isJsonObject(payload) && isJsonObject(payload.data)
      ? payload.data
      : payload;
  const list = Array.isArray(root)
    ? root
    : isJsonObject(root) && Array.isArray(root.fields)
      ? root.fields
      : [];
  const out: ContactFieldDefinition[] = [];
  for (const raw of list) {
    if (!isJsonObject(raw) || typeof raw.key !== "string") continue;
    const key = raw.key.trim();
    if (!key) continue;
    const label = typeof raw.label === "string" && raw.label.trim();
    out.push({
      key,
      label: label || key,
      type: asFieldType(raw.type),
      options: Array.isArray(raw.options)
        ? raw.options
            .map(asOption)
            .filter((o): o is ContactFieldOption => o !== null)
        : [],
    });
  }
  return out;
};

/** Statuses that mean "this backend has no contact-fields module". */
const UNSUPPORTED = new Set([404, 405, 501]);

export const contactFieldsService = {
  /**
   * `GET /contact-fields`. Resolves `null` when the route does not exist on
   * this backend (older deploys), so callers can hide field conditions rather
   * than show an empty picker that reads as "you have no fields".
   */
  async list(signal?: AbortSignal): Promise<ContactFieldDefinition[] | null> {
    const orgId = getSelectedOrganizationId();
    try {
      const res = await apiClient.request<unknown>({
        method: "GET",
        url: "/contact-fields",
        signal,
        timeout: 15_000,
        headers: {
          ...(orgId ? { "x-org-id": orgId } : {}),
          "x-onchain-silent-error": "1",
        },
      });
      return parseContactFields(res.data);
    } catch (e) {
      const status = (e as AxiosError).response?.status;
      if (typeof status === "number" && UNSUPPORTED.has(status)) return null;
      throw e;
    }
  },
};
