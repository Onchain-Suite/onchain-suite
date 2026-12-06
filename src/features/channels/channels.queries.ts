import { queryOptions } from "@tanstack/react-query";

import { parseDomainDns } from "./utils/domain-dns";
import { CONNECTIONS_PREFIX, connectionsService } from "@/integrations";
import { senderIdentitiesService } from "@/settings";

/**
 * Keys for the Channels tab. The SMS and WhatsApp reads sit under the
 * connections prefix so saving a connection refreshes them too.
 */
export const channelsKeys = {
  smsWebhook: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "sms", "webhook", orgId] as const,
  whatsappWebhook: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "whatsapp", "webhook", orgId] as const,
  smsUsage: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "sms", "usage", orgId] as const,
  smsManaged: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "sms", "managed", orgId] as const,
  whatsappEmbedded: (orgId: string | null) =>
    [...CONNECTIONS_PREFIX, "whatsapp", "embedded", orgId] as const,
  /** A domain's DNS report. Keyed by domain so each panel owns its own. */
  domainDns: (domainId: string) =>
    ["channels", "sender-domain-dns", domainId] as const,
  domainProvision: (domainId: string) =>
    ["channels", "sender-domain-provision", domainId] as const,
};

export const channelsQueries = {
  smsWebhook: (orgId: string | null) =>
    queryOptions({
      queryKey: channelsKeys.smsWebhook(orgId),
      retry: false,
      queryFn: () => connectionsService.smsWebhookSetup(orgId ?? undefined),
    }),

  whatsappWebhook: (orgId: string | null) =>
    queryOptions({
      queryKey: channelsKeys.whatsappWebhook(orgId),
      retry: false,
      queryFn: () =>
        connectionsService.whatsappWebhookSetup(orgId ?? undefined),
    }),

  smsUsage: (orgId: string | null) =>
    queryOptions({
      queryKey: channelsKeys.smsUsage(orgId),
      retry: false,
      staleTime: 5 * 60_000,
      queryFn: () => connectionsService.smsManagedUsage(orgId ?? undefined),
    }),

  smsManaged: (orgId: string | null) =>
    queryOptions({
      queryKey: channelsKeys.smsManaged(orgId),
      retry: false,
      staleTime: 60_000,
      queryFn: () => connectionsService.smsManagedStatus(orgId ?? undefined),
    }),

  whatsappEmbedded: (orgId: string | null) =>
    queryOptions({
      queryKey: channelsKeys.whatsappEmbedded(orgId),
      retry: false,
      staleTime: 5 * 60_000,
      queryFn: () =>
        connectionsService.whatsappEmbeddedSettings(orgId ?? undefined),
    }),

  domainDns: (domainId: string, orgId: string | undefined) =>
    queryOptions({
      queryKey: channelsKeys.domainDns(domainId),
      retry: false,
      queryFn: async () =>
        parseDomainDns(
          await senderIdentitiesService.getDomainDns(domainId, orgId)
        ),
    }),

  domainProvision: (domainId: string, orgId: string | undefined) =>
    queryOptions({
      queryKey: channelsKeys.domainProvision(domainId),
      retry: false,
      staleTime: 5 * 60 * 1000,
      queryFn: () => senderIdentitiesService.provisionDomain(domainId, orgId),
    }),
};
