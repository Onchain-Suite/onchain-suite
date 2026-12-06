import { queryOptions } from "@tanstack/react-query";

import { automationService } from "@/automation/automation.service";
import {
  type CatalogTypes,
  parseCatalogEntries,
} from "@/automation/utils/builder-menus";
import { pickArray } from "@/automation/utils/coerce";
import { campaignsService } from "@/campaigns";

/**
 * Keys and `queryOptions` for the builder's reads. The key shapes are the
 * ones the inline literals used before, so existing cache writes and
 * invalidations (`["automations"]`) keep matching.
 */
export const automationBuilderKeys = {
  emailTemplates: () => ["automations", "builder", "email-templates"] as const,
  catalogTypes: () => ["automations", "builder", "catalog-types"] as const,
  campaigns: () => ["automations", "builder", "campaigns"] as const,
  projectContracts: () =>
    ["automations", "builder", "project-contracts"] as const,
  onchainCatalog: () => ["automations", "builder", "onchain-catalog"] as const,
  eventsCatalog: () => ["automations", "builder", "events-catalog"] as const,
  /** Prefix of every `contractEvents` key, for invalidating them together. */
  contractEventsAll: () =>
    ["automations", "builder", "contract-events"] as const,
  contractEvents: (chain: string, address: string, presetType: string) =>
    [
      ...automationBuilderKeys.contractEventsAll(),
      chain,
      address,
      presetType,
    ] as const,
  schema: (rendererType: string | undefined, schemaType: string) =>
    ["automations", "builder", "schema", rendererType, schemaType] as const,
  detail: (automationId: string) =>
    ["automations", "detail", automationId] as const,
  graph: (automationId: string) =>
    ["automations", automationId, "builder"] as const,
  watches: (automationId: string) =>
    ["automations", automationId, "watches"] as const,
  flowAnalytics: (automationId: string) =>
    ["automations", "flow-analytics", automationId] as const,
  /** One saved contract interface; the organization is not part of the key. */
  contractInterface: (chain: string, address: string) =>
    ["contract-interface", chain, address] as const,
};

export const automationBuilderQueries = {
  /**
   * A contract's own events (backend falls back to the well-known catalog).
   * `presetType` is "" for a free-form event pick: presets are keyed because
   * `presetMatch` depends on which preset is asking.
   */
  contractEvents: (chain: string, address: string, presetType: string) =>
    queryOptions({
      queryKey: automationBuilderKeys.contractEvents(
        chain,
        address,
        presetType
      ),
      queryFn: () =>
        automationService.getContractEvents(
          chain,
          address,
          undefined,
          presetType || undefined
        ),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60 * 60 * 1000,
    }),

  emailTemplates: () =>
    queryOptions({
      queryKey: automationBuilderKeys.emailTemplates(),
      queryFn: async () => {
        try {
          const res = await automationService.listBuilderEmailTemplates();
          return pickArray(res);
        } catch {
          return [];
        }
      },
      retry: false,
      refetchOnWindowFocus: false,
    }),

  /**
   * The catalogs are the authority on what can be published: the backend
   * rejects any node whose `type` is in neither of them
   * (`UNSUPPORTED_NODE_TYPE`). Each half fails soft to `null` so one failed
   * fetch does not empty the other.
   */
  catalogTypes: () =>
    queryOptions({
      queryKey: automationBuilderKeys.catalogTypes(),
      queryFn: async (): Promise<CatalogTypes> => {
        const [triggers, actions] = await Promise.all([
          automationService.listTriggerTypes().catch(() => null),
          automationService.listActionTypes().catch(() => null),
        ]);
        return {
          triggers: parseCatalogEntries(triggers),
          actions: parseCatalogEntries(actions),
        };
      },
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30 * 60 * 1000,
    }),

  campaigns: () =>
    queryOptions({
      queryKey: automationBuilderKeys.campaigns(),
      queryFn: () => campaignsService.listCampaigns({ limit: 100 }),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  projectContracts: () =>
    queryOptions({
      queryKey: automationBuilderKeys.projectContracts(),
      queryFn: () => automationService.getBuilderProjectContracts(),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  onchainCatalog: () =>
    queryOptions({
      queryKey: automationBuilderKeys.onchainCatalog(),
      queryFn: () => automationService.getOnchainCatalog(),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 300_000,
    }),

  eventsCatalog: () =>
    queryOptions({
      queryKey: automationBuilderKeys.eventsCatalog(),
      queryFn: () => automationService.getEventsCatalog(),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 300_000,
    }),

  detail: (automationId: string) =>
    queryOptions({
      queryKey: automationBuilderKeys.detail(automationId),
      queryFn: () => automationService.getAutomation(automationId),
      retry: false,
      refetchOnWindowFocus: false,
    }),

  graph: (automationId: string) =>
    queryOptions({
      queryKey: automationBuilderKeys.graph(automationId),
      queryFn: () => automationService.getBuilder(automationId),
      retry: false,
      refetchOnWindowFocus: false,
    }),

  /** What the automation is subscribed to right now (live automations only). */
  watches: (automationId: string) =>
    queryOptions({
      queryKey: automationBuilderKeys.watches(automationId),
      queryFn: () => automationService.getWatches(automationId),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    }),

  flowAnalytics: (automationId: string) =>
    queryOptions({
      queryKey: automationBuilderKeys.flowAnalytics(automationId),
      queryFn: () => automationService.getFlowAnalytics(automationId),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    }),

  contractInterface: (
    chain: string,
    address: string,
    organizationId: string | undefined
  ) =>
    queryOptions({
      queryKey: automationBuilderKeys.contractInterface(chain, address),
      queryFn: () =>
        automationService.getContractInterface(chain, address, organizationId),
    }),
};
