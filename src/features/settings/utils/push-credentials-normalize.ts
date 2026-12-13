import { isJsonObject } from "@/lib/utils";

import type {
  PushCredential,
  PushProvider,
} from "@/settings/types/push-credentials";
import { unwrapEnvelope } from "@/settings/utils/service-http";

export const asString = (v: unknown): string =>
  typeof v === "string" ? v : "";
const asBool = (v: unknown): boolean => v === true;
const asNullableString = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;

const toProvider = (value: unknown): PushProvider | null =>
  value === "apns" || value === "fcm" ? value : null;

/**
 * Coerce one raw credential object into a typed `PushCredential`. A provider
 * other than apns/fcm yields null: the UI has a row per known provider, so an
 * unknown one is dropped rather than shown as APNs.
 */
const normalizeCredential = (raw: unknown): PushCredential | null => {
  if (!isJsonObject(raw)) return null;
  const provider = toProvider(raw.provider);
  if (!provider) return null;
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
  const root = unwrapEnvelope<unknown>(payload);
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
