import { isJsonObject } from "@/lib/utils";

import type {
  DomainAuthMap,
  DomainProvisionProvider,
  DomainProvisionResult,
  SenderDomainRecord,
  SenderIdentity,
  SenderIdentityStatus,
} from "../contracts";

/**
 * Pure normalizers for the sender identities API family: envelope unwrapping,
 * tolerant field picking, status classification and row shaping. No network.
 */

export const extractData = <T>(payload: unknown): T => {
  if (isJsonObject(payload) && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
};

export const toArray = (payload: unknown): unknown[] => {
  const root = extractData<unknown>(payload);
  if (Array.isArray(root)) return root;
  if (isJsonObject(root) && Array.isArray(root.items)) return root.items;
  if (isJsonObject(root) && Array.isArray(root.data)) return root.data;
  return [];
};

const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
};

const pickBoolean = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (
        ["pass", "passed", "verified", "true", "valid", "ok"].includes(
          normalized
        )
      ) {
        return true;
      }
      if (
        ["fail", "failed", "false", "invalid", "pending"].includes(normalized)
      ) {
        return false;
      }
    }
  }
  return undefined;
};

const pickBooleanLike = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") {
      if (value === 1) return true;
      if (value === 0) return false;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["true", "1", "yes", "default", "verified"].includes(normalized)) {
        return true;
      }
      if (["false", "0", "no"].includes(normalized)) {
        return false;
      }
    }
  }
  return undefined;
};

/**
 * Classify a backend status string into {@link SenderIdentityStatus}, returning
 * `undefined` when no value is recognized so callers can fall back to their own
 * derivation (e.g. `dkim && spf`). Accepts several candidate values and uses
 * the first recognized one.
 *
 * Substring matching on "ver" is a trap: the backend's intermediate states
 * ("VERIFICATION_IN_PROGRESS", "VERIFICATION_NOT_STARTED") and "unverified" all
 * contain it, so a naive `includes("ver")` marks a domain still being checked
 * as verified. We therefore classify intermediate/not-yet states FIRST, then
 * failures, and only then treat a remaining "ver" as verified. Separators are
 * stripped so "not_started" / "in-progress" match regardless of delimiter.
 *
 * Mirrors `normalizeDomainStatus` in the domain list UI
 * (channels/utils/domain-status.ts); kept here with the varargs +
 * `undefined` contract this service depends on.
 */
export const resolveExplicitStatus = (
  ...values: unknown[]
): SenderIdentityStatus | undefined => {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const normalized = value
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, "");
    if (!normalized) continue;
    // Not-yet / in-flight states FIRST. Several contain "ver"
    // ("verificationinprogress", "verificationnotstarted", "unverified") and
    // must not read as verified.
    if (
      normalized.includes("pend") ||
      normalized.includes("progress") ||
      normalized.includes("notstart") ||
      normalized.includes("checking") ||
      normalized.includes("queue") ||
      normalized.includes("processing") ||
      normalized.includes("awaiting") ||
      normalized.includes("unverified")
    ) {
      return "pending";
    }
    if (normalized.includes("fail")) return "failed";
    if (normalized.includes("ver")) return "verified";
  }
  return undefined;
};

/**
 * Build the per-domain authentication map from
 * `GET /sender-identities/domains/authentication` (array or keyed-object
 * payloads are both accepted).
 */
export const extractDomainAuthMap = (payload: unknown): DomainAuthMap => {
  const map: DomainAuthMap = new Map();
  const root = extractData<unknown>(payload);

  const addEntry = (domain: string | undefined, value: unknown) => {
    if (!domain || !isJsonObject(value)) return;
    const dkim = pickBoolean(
      value.dkim,
      value.dkimValid,
      value.dkimVerified,
      value.dkimStatus
    );
    const spf = pickBoolean(
      value.spf,
      value.spfValid,
      value.spfVerified,
      value.spfStatus
    );
    // Only record what the rollup explicitly states - fabricated statuses
    // would be mistaken for backend truth downstream.
    map.set(domain, {
      dkim,
      spf,
      status: resolveExplicitStatus(
        value.status,
        value.verificationStatus,
        value.state
      ),
    });
  };

  if (Array.isArray(root)) {
    for (const entry of root) {
      if (!isJsonObject(entry)) continue;
      addEntry(
        pickString(entry.domain, entry.name, entry.hostname, entry.host),
        entry
      );
    }
    return map;
  }

  if (!isJsonObject(root)) return map;
  for (const [domain, value] of Object.entries(root)) {
    addEntry(domain, value);
  }
  return map;
};

/**
 * Normalize `GET /sender-identities` rows into {@link SenderIdentity},
 * merging per-domain DKIM/SPF state when the authentication rollup is
 * available. Default identity sorts first, then by email.
 */
export const normalizeSenderIdentities = (
  payload: unknown,
  domainMap: DomainAuthMap = new Map()
): SenderIdentity[] => {
  return toArray(payload)
    .map((entry, index) => {
      if (!isJsonObject(entry)) return null;
      const email = pickString(
        entry.email,
        entry.senderEmail,
        entry.address,
        entry.fromEmail
      );
      if (!email) return null;
      const domain = email.includes("@") ? (email.split("@").pop() ?? "") : "";
      const domainState = domainMap.get(domain);
      // Keep dkim/spf unknown (undefined) until the status is resolved - a
      // VERIFIED identity with no per-record rollup data should render its
      // checks as passed, not failed.
      const dkim =
        pickBoolean(
          entry.dkim,
          entry.dkimValid,
          entry.dkimVerified,
          entry.dkimStatus
        ) ?? domainState?.dkim;
      const spf =
        pickBoolean(
          entry.spf,
          entry.spfValid,
          entry.spfVerified,
          entry.spfStatus
        ) ?? domainState?.spf;
      const status =
        resolveExplicitStatus(
          entry.status,
          entry.verificationStatus,
          entry.state,
          domainState?.status
        ) ?? (dkim && spf ? "verified" : "pending");
      return {
        id:
          pickString(entry.id, entry.senderId, entry.identityId) ??
          `${email}-${index}`,
        email,
        name:
          pickString(entry.name, entry.senderName, entry.displayName) ??
          email.split("@")[0] ??
          "Sender",
        domain,
        dkim: dkim ?? status === "verified",
        spf: spf ?? status === "verified",
        status,
        isDefault:
          pickBooleanLike(entry.isDefault, entry.default, entry.isPrimary) ??
          false,
      } satisfies SenderIdentity;
    })
    .filter((row): row is SenderIdentity => Boolean(row))
    .sort((left, right) => {
      if (left.isDefault !== right.isDefault) return left.isDefault ? -1 : 1;
      return left.email.localeCompare(right.email);
    });
};

export const toDomainRecords = (payload: unknown): SenderDomainRecord[] =>
  toArray(payload).filter(isJsonObject) as SenderDomainRecord[];

/**
 * Shape `POST /domain/{id}/provision` defensively: any missing or mistyped
 * field becomes an empty string / empty list / undefined rather than throwing.
 */
export const parseProvisionResult = (
  payload: unknown
): DomainProvisionResult => {
  const obj = isJsonObject(payload) ? payload : {};
  const providers = Array.isArray(obj.providers)
    ? obj.providers.filter(isJsonObject).map((p): DomainProvisionProvider => ({
        provider: typeof p.provider === "string" ? p.provider : "",
        status: typeof p.status === "string" ? p.status : "",
        records: Array.isArray(p.records)
          ? p.records.filter(isJsonObject).map((r) => ({
              host: typeof r.host === "string" ? r.host : "",
              type: typeof r.type === "string" ? r.type : "",
              value: typeof r.value === "string" ? r.value : "",
              valid: typeof r.valid === "boolean" ? r.valid : undefined,
            }))
          : [],
        reason: typeof p.reason === "string" ? p.reason : undefined,
      }))
    : [];
  return {
    domain: typeof obj.domain === "string" ? obj.domain : "",
    providers,
  };
};
