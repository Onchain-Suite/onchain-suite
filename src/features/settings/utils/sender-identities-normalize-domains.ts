import { isJsonObject } from "@/lib/utils";

import type {
  DomainProvisionProvider,
  DomainProvisionResult,
  SenderDomainRecord,
} from "../contracts";
import { toArray } from "@/settings/utils/sender-identities-normalize-envelope";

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
