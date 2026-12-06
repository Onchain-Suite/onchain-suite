import { queryOptions } from "@tanstack/react-query";

import type { SenderIdentity } from "./contracts";
import { senderIdentitiesDomainsService } from "./sender-identities-domains.service";
import { senderIdentitiesIdentitiesService } from "./sender-identities-identities.service";
import { pickOrgId } from "./sender-identities-request";

export const senderIdentitiesKeys = {
  all: ["sender-identities"] as const,
  list: (orgId: string | null) =>
    [...senderIdentitiesKeys.all, "list", orgId] as const,
  domains: (orgId: string | null) =>
    [...senderIdentitiesKeys.all, "domains", orgId] as const,
  domainAuthentication: (orgId: string | null) =>
    [...senderIdentitiesKeys.all, "domain-authentication", orgId] as const,
};

/** Derived views of the identity list: use as `select`, never a second key. */
export const senderIdentitiesSelectors = {
  verified: (identities: SenderIdentity[]) =>
    identities.filter((identity) => identity.status === "verified"),
  hasVerified: (identities: SenderIdentity[]) =>
    identities.some((identity) => identity.status === "verified"),
};

/**
 * One endpoint, one key: every reader of the sender identity list, the org's
 * domains and the domain authentication rollup uses these, so each request
 * fires once per page. Invalidate with `senderIdentitiesQueries.x(orgId).queryKey`
 * (or `senderIdentitiesKeys.all` after a domain change, since identity status
 * derives from domain authentication). `retry: false` throughout: a failure
 * is surfaced, not retried.
 */
export const senderIdentitiesQueries = {
  list: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: senderIdentitiesKeys.list(orgId),
      retry: false,
      // Domain authentication comes through its own query, so a screen that
      // also reads it (the setup checklist) shares one request.
      queryFn: ({ client }) =>
        senderIdentitiesIdentitiesService.listSenderIdentities(
          orgId ?? undefined,
          () =>
            client.fetchQuery(
              senderIdentitiesQueries.domainAuthentication(orgId)
            )
        ),
    });
  },
  domains: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: senderIdentitiesKeys.domains(orgId),
      retry: false,
      queryFn: () =>
        senderIdentitiesDomainsService.listDomains(orgId ?? undefined),
    });
  },
  domainAuthentication: (organizationId?: string | null) => {
    const orgId = pickOrgId(organizationId ?? undefined);
    return queryOptions({
      queryKey: senderIdentitiesKeys.domainAuthentication(orgId),
      retry: false,
      queryFn: () =>
        senderIdentitiesIdentitiesService.getDomainAuthentication(
          orgId ?? undefined
        ),
    });
  },
};
