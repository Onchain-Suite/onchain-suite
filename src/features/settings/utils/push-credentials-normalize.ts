import { isJsonObject } from "@/lib/utils";

import type { PushCredential } from "@/settings/types/push-credentials";

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

export const asString = (v: unknown): string =>
  typeof v === "string" ? v : "";
const asBool = (v: unknown): boolean => v === true;
const asNullableString = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;

/** Coerce one raw credential object into a typed `PushCredential`. */
const normalizeCredential = (raw: unknown): PushCredential | null => {
  if (!isJsonObject(raw)) return null;
  const provider = raw.provider === "fcm" ? "fcm" : "apns";
  const config = isJsonObject(raw.config) ? raw.config : {};
  return {
    provider,
    config: config as PushCredential["config"],
    fingerprint: asString(raw.fingerprint),
    verified: asBool(raw.verified),
    verifiedAt: asNullableString(raw.verifiedAt),
    lastError: asNullableString(raw.lastError),
    updatedAt: asString(raw.updatedAt),
  };
};

/** GET / PUT responses may be `{ credentials: [...] }`, a bare array, or a
 *  single credential object - normalize all three to a list. */
export const normalizeList = (payload: unknown): PushCredential[] => {
  const root = extractData<unknown>(payload);
  const arr = Array.isArray(root)
    ? root
    : isJsonObject(root) && Array.isArray(root.credentials)
      ? root.credentials
      : isJsonObject(root) && isJsonObject(root.credential)
        ? [root.credential]
        : isJsonObject(root) && typeof root.provider === "string"
          ? [root]
          : [];
  return arr
    .map((c) => normalizeCredential(c))
    .filter((c): c is PushCredential => c !== null);
};
