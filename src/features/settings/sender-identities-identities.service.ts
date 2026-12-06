import type {
  CreateSenderIdentityBody,
  DomainAuthMap,
  SenderIdentity,
} from "./contracts";
import { request } from "./sender-identities-request";
import {
  extractDomainAuthMap,
  normalizeSenderIdentities,
} from "./utils/sender-identities-normalize";

/** `/sender-identities*` endpoints: the org's From addresses. */
export const senderIdentitiesIdentitiesService = {
  /** `GET /sender-identities/domains/authentication` as a domain-keyed map. */
  async getDomainAuthentication(orgId?: string): Promise<DomainAuthMap> {
    const payload = await request<unknown>(
      { method: "GET", url: "/sender-identities/domains/authentication" },
      orgId
    );
    return extractDomainAuthMap(payload);
  },

  /**
   * Normalized org sender identities. Fetches the identity list and the
   * per-domain authentication rollup in parallel (the rollup is best-effort)
   * and merges them, so `status === "verified"` is reliable for gating.
   *
   * `GET /sender-identities`, joined with domain authentication. Pass
   * `loadDomainAuth` to read that through a shared cache (the query layer
   * does), so the authentication URL is fetched once per screen.
   */
  async listSenderIdentities(
    orgId?: string,
    loadDomainAuth: () => Promise<DomainAuthMap> = () =>
      senderIdentitiesIdentitiesService.getDomainAuthentication(orgId)
  ): Promise<SenderIdentity[]> {
    const [identities, domainAuth] = await Promise.all([
      request<unknown>({ method: "GET", url: "/sender-identities" }, orgId),
      loadDomainAuth().catch(() => null),
    ]);
    return normalizeSenderIdentities(
      identities,
      domainAuth ?? extractDomainAuthMap(null)
    );
  },

  /** `POST /sender-identities` - create a From-address on a verified domain. */
  createSenderIdentity(body: CreateSenderIdentityBody, orgId?: string) {
    return request<unknown>(
      { method: "POST", url: "/sender-identities", data: body },
      orgId
    );
  },

  /**
   * `PATCH /sender-identities/{id}` - change the display name only.
   *
   * The name is what recipients read above the subject; the address is
   * immutable here because a different address needs its own verification.
   * Renaming does NOT reset verification - no email-auth mechanism binds the
   * display name - so a verified sender stays verified through this.
   *
   * Send an empty string to clear the name and send from the bare address.
   */
  renameSenderIdentity(senderIdentityId: string, name: string, orgId?: string) {
    return request<unknown>(
      {
        method: "PATCH",
        url: `/sender-identities/${senderIdentityId}`,
        data: { name },
      },
      orgId
    );
  },

  /** `DELETE /sender-identities/{id}`. */
  deleteSenderIdentity(senderIdentityId: string, orgId?: string) {
    return request<unknown>(
      { method: "DELETE", url: `/sender-identities/${senderIdentityId}` },
      orgId
    );
  },

  /** `POST /sender-identities/{id}/recheck`. */
  recheckSenderIdentity(senderIdentityId: string, orgId?: string) {
    return request<unknown>(
      {
        method: "POST",
        url: `/sender-identities/${senderIdentityId}/recheck`,
      },
      orgId
    );
  },

  /** `PUT /sender-identities/default` - the org's default From identity. */
  setDefaultSenderIdentity(senderIdentityId: string, orgId?: string) {
    return request<unknown>(
      {
        method: "PUT",
        url: "/sender-identities/default",
        data: { senderIdentityId },
      },
      orgId
    );
  },
};
