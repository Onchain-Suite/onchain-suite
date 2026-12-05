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
};

export const automationBuilderQueries = {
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
};
