import { isJsonObject } from "@/lib/utils";

import type { DomainAuthMap } from "../contracts";
import { extractData } from "@/settings/utils/sender-identities-normalize-envelope";
import {
  pickBoolean,
  pickString,
} from "@/settings/utils/sender-identities-normalize-pick";
import { resolveExplicitStatus } from "@/settings/utils/sender-identities-normalize-status";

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
