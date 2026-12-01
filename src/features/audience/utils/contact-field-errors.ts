import { isJsonObject } from "@/lib/utils";

import type {
  ContactFieldErrorCode,
  ContactFieldValueError,
} from "../contracts/contact-fields";

/** What a failed contact-fields call told us, read off the HTTP error. */
export interface ContactFieldErrorInfo {
  status: number | null;
  code: ContactFieldErrorCode | string | null;
  message: string | null;
  /** 409 FIELD_TYPE_CHANGE_CONFLICT: contacts whose values block the change. */
  count: number | null;
  /** 400 FIELD_VALUE_INVALID: one entry per rejected key. */
  errors: ContactFieldValueError[];
}

const toValueErrors = (v: unknown): ContactFieldValueError[] =>
  Array.isArray(v)
    ? v.flatMap((e) =>
        isJsonObject(e) && typeof e.key === "string"
          ? [
              {
                key: e.key,
                reason:
                  typeof e.reason === "string" && e.reason
                    ? e.reason
                    : "This value is not valid.",
              },
            ]
          : []
      )
    : [];

/**
 * Read an axios-shaped error. The domain fields can sit at the body root
 * (`{ code, count }`, Nest's default) or under `error` (the app envelope),
 * so both are checked, nested first.
 */
export const readContactFieldError = (e: unknown): ContactFieldErrorInfo => {
  const response =
    isJsonObject(e) && isJsonObject(e.response) ? e.response : null;
  const status = typeof response?.status === "number" ? response.status : null;
  const body = isJsonObject(response?.data) ? response.data : {};
  const nested = isJsonObject(body.error) ? body.error : {};
  const pick = (k: string): unknown => nested[k] ?? body[k];
  const details = isJsonObject(nested.details) ? nested.details : {};
  const code = pick("code");
  const message = pick("message");
  const count = pick("count") ?? details.count;
  return {
    status,
    code: typeof code === "string" ? code : null,
    message: typeof message === "string" ? message : null,
    count: typeof count === "number" && Number.isFinite(count) ? count : null,
    errors: toValueErrors(pick("errors") ?? details.errors),
  };
};

const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** A sentence a person can act on, for a failed definition write. */
export const contactFieldErrorMessage = (
  info: ContactFieldErrorInfo
): string => {
  switch (info.code) {
    case "FIELD_KEY_RESERVED":
      return "That key is already used by a built-in contact property. Pick another key.";
    case "FIELD_KEY_INVALID":
      return "Keys start with a lowercase letter and use only lowercase letters, numbers and underscores (64 characters at most).";
    case "FIELD_LIMIT_REACHED":
      return "This workspace has reached its limit of contact fields. Delete one you no longer use to add another.";
    case "FIELD_DEFAULT_INVALID":
      return "The default value does not fit this field's type. Change it or clear it.";
    case "FIELD_KEY_EXISTS":
      return "A field with this key already exists. Keys must be unique.";
    case "FIELD_TYPE_CHANGE_CONFLICT":
      return info.count !== null
        ? `${plural(info.count, "contact has a value", "contacts have values")} that can't be converted to the new type, so the type was not changed. Clear or fix those values first, or keep the current type.`
        : "Some contacts have values that can't be converted to the new type, so the type was not changed.";
    case "FIELD_VALUE_INVALID":
      return "Some values were not saved. Check the highlighted fields.";
    default:
      if (info.status === 403)
        return "Only owners and admins can change contact fields.";
      return info.message ?? "Something went wrong. Try again.";
  }
};
