import { isJsonObject } from "@/lib/utils";

import type { DomainAuthMap, SenderIdentity } from "../contracts";
import { toArray } from "@/settings/utils/sender-identities-normalize-envelope";
import {
  pickBoolean,
  pickBooleanLike,
  pickString,
} from "@/settings/utils/sender-identities-normalize-pick";
import { resolveExplicitStatus } from "@/settings/utils/sender-identities-normalize-status";

/**
 * Pure normalizers for the sender identities API family: envelope unwrapping,
 * tolerant field picking, status classification and row shaping. No network.
 * This file is the public entry; the parts live in sibling
 * `sender-identities-normalize-*.ts` files.
 */

export { extractDomainAuthMap } from "@/settings/utils/sender-identities-normalize-auth";
export {
  parseProvisionResult,
  toDomainRecords,
} from "@/settings/utils/sender-identities-normalize-domains";
export {
  extractData,
  toArray,
} from "@/settings/utils/sender-identities-normalize-envelope";
export { resolveExplicitStatus } from "@/settings/utils/sender-identities-normalize-status";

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
