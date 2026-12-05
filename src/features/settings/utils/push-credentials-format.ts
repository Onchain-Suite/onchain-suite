import { APNS_TEN_CHARS } from "@/settings/constants/push-credentials";
import type {
  ApnsConfig,
  ApnsInput,
  FcmConfig,
  PushCredential,
} from "@/settings/push-credentials.service";

export interface ApnsDraft {
  privateKey: string;
  keyId: string;
  teamId: string;
  bundleId: string;
  sandbox: boolean;
}

export type FcmParseResult =
  | { ok: true; serviceAccount: Record<string, unknown> }
  | { ok: false; reason: "invalidJson" | "missingFields" };

/** Initial APNs draft: ids prefilled from an existing credential's config. */
export function apnsDraftFromCredential(
  existing: PushCredential | null
): ApnsDraft {
  const cfg = (existing?.config ?? {}) as ApnsConfig;
  return {
    privateKey: "",
    keyId: cfg.keyId ?? "",
    teamId: cfg.teamId ?? "",
    bundleId: cfg.bundleId ?? "",
    sandbox: cfg.sandbox ?? false,
  };
}

export function isApnsDraftValid(draft: ApnsDraft): boolean {
  return (
    draft.privateKey.trim().length > 0 &&
    APNS_TEN_CHARS.test(draft.keyId.trim()) &&
    APNS_TEN_CHARS.test(draft.teamId.trim()) &&
    draft.bundleId.trim().length > 0
  );
}

export function buildApnsInput(draft: ApnsDraft): ApnsInput {
  return {
    privateKey: draft.privateKey.trim(),
    keyId: draft.keyId.trim(),
    teamId: draft.teamId.trim(),
    bundleId: draft.bundleId.trim(),
    sandbox: draft.sandbox,
  };
}

/** Parse the pasted/uploaded service-account JSON and check the required keys. */
export function parseFcmServiceAccount(json: string): FcmParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, reason: "invalidJson" };
  }
  // `null`, arrays and primitives are valid JSON but not a service account.
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: "missingFields" };
  }
  const account = parsed as Record<string, unknown>;
  if (!account.project_id || !account.client_email || !account.private_key) {
    return { ok: false, reason: "missingFields" };
  }
  return { ok: true, serviceAccount: account };
}

export function apnsSummary(cred: PushCredential | null): string | null {
  if (!cred) return null;
  const c = cred.config as ApnsConfig;
  return [c.bundleId, c.sandbox ? "Sandbox" : "Production"]
    .filter(Boolean)
    .join(" · ");
}

export function fcmSummary(cred: PushCredential | null): string | null {
  if (!cred) return null;
  const c = cred.config as FcmConfig;
  return c.projectId ?? c.clientEmail ?? null;
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.readAsText(file);
  });
}
