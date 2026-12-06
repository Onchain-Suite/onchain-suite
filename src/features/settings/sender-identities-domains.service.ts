import type {
  DomainProvisionResult,
  DomainStatusResponse,
  SenderDomainRecord,
} from "./contracts";
import { request } from "./sender-identities-request";
import {
  parseProvisionResult,
  toDomainRecords,
} from "./utils/sender-identities-normalize";

/** `/domain*` endpoints: the org's sender domains and their DNS. */
export const senderIdentitiesDomainsService = {
  /** `GET /domain` - the org's sender domains. */
  async listDomains(orgId?: string): Promise<SenderDomainRecord[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/domain" },
      orgId
    );
    return toDomainRecords(payload);
  },

  /**
   * `POST /domain` - registers the domain and provisions it in Azure ACS.
   * Check `status` on the response: `VERIFIED` → done (skip the DNS screen),
   * `PENDING_VERIFICATION` → show the `getDomainDns` records, then `recheckDomain`.
   */
  createDomain(domain: string, orgId?: string) {
    return request<SenderDomainRecord>(
      { method: "POST", url: "/domain", data: { domain } },
      orgId
    );
  },

  /** `DELETE /domain/{id}` - removes a sender domain (e.g. a stuck pending one). */
  deleteDomain(domainId: string, orgId?: string) {
    return request<unknown>(
      { method: "DELETE", url: `/domain/${domainId}` },
      orgId
    );
  },

  /**
   * `GET /domain/{id}/dns` - the domain's DNS report: the records to publish,
   * what is live for each, conflicts, and whether the domain can send. Returned
   * as received; `parseDomainDns` (channels/utils/domain-dns) reads it.
   */
  getDomainDns(domainId: string, orgId?: string) {
    return request<unknown>(
      { method: "GET", url: `/domain/${domainId}/dns` },
      orgId
    );
  },

  /**
   * `POST /domain/{id}/provision` - authenticate the domain in EVERY configured
   * send provider (transactional `EMAIL_PROVIDER` + marketing `MARKETING_PROVIDER`)
   * and return all their DNS records together, so the customer can publish both
   * sets at once. A provider that isn't configured comes back `status:"skipped"`
   * (with `reason`); one that errors is `status:"error"`; neither fails the call.
   */
  async provisionDomain(
    domainId: string,
    orgId?: string
  ): Promise<DomainProvisionResult> {
    const payload = await request<unknown>(
      { method: "POST", url: `/domain/${domainId}/provision` },
      orgId
    );
    return parseProvisionResult(payload);
  },

  /**
   * `POST /domain/{id}/recheck` - re-checks published DNS against the provider.
   * The provider lookup can run well past the 30s api-client
   * default, so bound it explicitly at 120s rather than letting the default
   * abort a check that is still in flight.
   */
  recheckDomain(domainId: string, orgId?: string) {
    return request<DomainStatusResponse>(
      { method: "POST", url: `/domain/${domainId}/recheck`, timeout: 120_000 },
      orgId
    );
  },
};
