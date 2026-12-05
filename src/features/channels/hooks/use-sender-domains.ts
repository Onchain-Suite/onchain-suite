"use client";

import { useQuery } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { toSenderDomains } from "../utils/domain-status";
import { senderIdentitiesQueries } from "@/settings";

/** A domain's DNS report. Keyed by domain so each panel owns its own. */
export const senderDomainDnsKey = (domainId: string) =>
  ["channels", "sender-domain-dns", domainId] as const;

/**
 * The org's sending domains: one cache entry (`senderIdentitiesQueries.domains`)
 * shared by the Channels list (is email live?), the email panel and the setup
 * checklist, so verifying a domain turns the badge green without a second read.
 */
export function useSenderDomains() {
  const { organizationId } = useAccountOrg();
  const query = useQuery({
    ...senderIdentitiesQueries.domains(organizationId),
    enabled: Boolean(organizationId),
    select: toSenderDomains,
  });
  return { organizationId, query, domains: query.data };
}
