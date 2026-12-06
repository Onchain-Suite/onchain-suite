import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationListQueries } from "../automation-list.queries";
import { protocolTemplates } from "../data/protocol-templates";
import {
  filterByName,
  toAutomation,
  toDraft,
} from "../utils/automation-list-items";
import {
  buildListStats,
  buildTabCounts,
  pageCountFor,
} from "../utils/automation-list-stats";
import type { Automation, Draft } from "@/automation/types";

interface UseAutomationListDataArgs {
  activeTab: string;
  normalizedSearch: string;
  page: number;
  limit: number;
}

/** Everything the list screen reads: queries plus the rows, stats and counts derived from them. */
export function useAutomationListData({
  activeTab,
  normalizedSearch,
  page,
  limit,
}: UseAutomationListDataArgs) {
  const countsQuery = useQuery(automationListQueries.counts());
  const metricsQuery = useQuery(automationListQueries.metrics());
  const itemsQuery = useQuery(
    automationListQueries.tabList({
      activeTab,
      page,
      limit,
      q: normalizedSearch,
    })
  );
  const templatesQuery = useQuery({
    ...automationListQueries.templates(normalizedSearch),
    enabled: activeTab === "templates",
  });

  const items = itemsQuery.data?.items;

  const automations: Automation[] = useMemo(() => {
    if (activeTab !== "active") return [];
    return (items ?? []).map(toAutomation).filter((a): a is Automation => !!a);
  }, [activeTab, items]);

  const drafts: Draft[] = useMemo(() => {
    if (activeTab !== "drafts") return [];
    return (items ?? []).map(toDraft).filter((d): d is Draft => !!d);
  }, [activeTab, items]);

  const filteredAutomations = useMemo(
    () => filterByName(automations, normalizedSearch),
    [automations, normalizedSearch]
  );

  const stats = useMemo(
    () => buildListStats(metricsQuery.data, filteredAutomations),
    [metricsQuery.data, filteredAutomations]
  );

  const counts = useMemo(
    () =>
      buildTabCounts(countsQuery.data, stats, {
        drafts: drafts.length,
        savedTemplates: templatesQuery.data?.length ?? 0,
        protocolTemplates: protocolTemplates.length,
      }),
    [countsQuery.data, stats, drafts.length, templatesQuery.data?.length]
  );

  const pageCount = pageCountFor(itemsQuery.data?.total, limit);

  return {
    metricsLoading: metricsQuery.isLoading,
    itemsLoading: itemsQuery.isLoading,
    templates: templatesQuery.data,
    filteredAutomations,
    drafts,
    stats,
    counts,
    pageCount,
  };
}
