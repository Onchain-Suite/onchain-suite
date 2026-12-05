import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  ContactFieldDefinition,
  ContactFieldList,
  ContactFieldValues,
  CreateContactFieldInput,
  UpdateContactFieldInput,
  UpdateProfileFieldsResult,
} from "./contracts";
import {
  type ContactFieldErrorInfo,
  readContactFieldError,
} from "./utils/contact-field-errors";

export type {
  ContactFieldDefinition,
  ContactFieldValue,
  ContactFieldValues,
} from "./contracts/contact-fields";

const headers = () => {
  const orgId = getSelectedOrganizationId();
  return {
    ...(orgId ? { "x-org-id": orgId } : {}),
    // Callers own the messaging (inline errors, a hidden section on 404),
    // so the global error toast stays out of it.
    "x-onchain-silent-error": "1",
  };
};

const unwrap = (p: unknown): unknown =>
  isJsonObject(p) && "data" in p ? p.data : p;

/** An Error carrying the status, code, `count` and per-key `errors`. */
export class ContactFieldsError extends Error {
  readonly info: ContactFieldErrorInfo;
  constructor(e: unknown) {
    const info = readContactFieldError(e);
    super(info.message ?? "Contact fields request failed", { cause: e });
    this.name = "ContactFieldsError";
    this.info = info;
  }
}

const call = async <T>(
  run: () => Promise<{ data: unknown }>,
  read: (body: unknown) => T
) => {
  try {
    const res = await run();
    return read(unwrap(res.data));
  } catch (e) {
    throw new ContactFieldsError(e);
  }
};

const readFields = (body: unknown): ContactFieldDefinition[] => {
  const list =
    isJsonObject(body) && Array.isArray(body.fields) ? body.fields : [];
  return (list as ContactFieldDefinition[])
    .slice()
    .sort((a, b) => a.position - b.position);
};

const readDefinition = (body: unknown) => body as ContactFieldDefinition;

const fieldPath = (id: string) => `/contact-fields/${encodeURIComponent(id)}`;

export const contactFieldsService = {
  /**
   * Every definition, in position order. Resolves `null` on a 404: an older
   * backend has no `/contact-fields`, and the UI hides the feature rather
   * than reporting an error.
   */
  async list(signal?: AbortSignal): Promise<ContactFieldDefinition[] | null> {
    try {
      return await call(
        () =>
          apiClient.get("/contact-fields", {
            headers: headers(),
            signal,
            timeout: 15_000,
          }),
        readFields
      );
    } catch (e) {
      if (e instanceof ContactFieldsError && e.info.status === 404) return null;
      throw e;
    }
  },

  create(input: CreateContactFieldInput) {
    return call(
      () => apiClient.post("/contact-fields", input, { headers: headers() }),
      readDefinition
    );
  },

  update(id: string, input: UpdateContactFieldInput) {
    return call(
      () => apiClient.patch(fieldPath(id), input, { headers: headers() }),
      readDefinition
    );
  },

  remove(id: string) {
    return call(
      () => apiClient.delete(fieldPath(id), { headers: headers() }),
      () => undefined
    );
  },

  reorder(ids: string[]): Promise<ContactFieldList> {
    return call(
      () =>
        apiClient.put("/contact-fields/order", { ids }, { headers: headers() }),
      (body) => ({ fields: readFields(body) })
    );
  },

  /** Write a contact's values; `null` clears one. */
  updateProfileFields(
    profileId: string,
    fields: ContactFieldValues
  ): Promise<UpdateProfileFieldsResult> {
    return call(
      () =>
        apiClient.patch(
          `/audience/profiles/${encodeURIComponent(profileId)}/fields`,
          { fields },
          { headers: headers() }
        ),
      (body) => {
        const o = isJsonObject(body) ? body : {};
        return {
          fields: (isJsonObject(o.fields)
            ? o.fields
            : {}) as ContactFieldValues,
          changed: Array.isArray(o.changed)
            ? o.changed.filter((k): k is string => typeof k === "string")
            : [],
        };
      }
    );
  },
};
