"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { dashboardQueries } from "../dashboard.queries";
import { type TodayInput, todayItems } from "../utils/today";
import { useSetupSteps } from "./use-setup-steps";
import { analyticsQueries } from "@/analytics";
import { automationListQueries, pickLoops, toLoopRow } from "@/automation";
import { campaignQueries } from "@/campaigns";
import { inboxQueries } from "@/inbox";
import { notificationsQueries } from "@/notifications";

/** Loops shown in "Running on its own", and paused Loops turned into to-dos. */
const LOOP_LIMIT = 5;

/**
 * Everything Home's "today" view reads, in parallel. Each query shares its key
 * with the screen that owns the data (Inbox, Campaigns, the bell, Analytics),
 * so Home adds no request those screens would not make, and a change there
 * shows up here. Every read fails quietly: its item or panel is just absent.
 */
export function useToday() {
  const common = { retry: false, refetchOnWindowFocus: false } as const;

  const unreadCount = useQuery({
    ...common,
    ...inboxQueries.unreadCount(),
    staleTime: 60_000,
  });
  const hasUnread = (unreadCount.data?.unreadCount ?? 0) > 0;
  const latestUnread = useQuery({
    ...common,
    ...dashboardQueries.latestUnread(),
    enabled: hasUnread,
  });

  // Under "automations", so every Loop mutation (which invalidates that
  // prefix) refreshes Home too: a resumed Loop leaves the list at once.
  const paused = useQuery({
    ...common,
    ...automationListQueries.home("paused", LOOP_LIMIT),
  });
  const live = useQuery({
    ...common,
    ...automationListQueries.home("active", LOOP_LIMIT),
  });

  const campaigns = useQuery({
    ...common,
    ...campaignQueries.list(),
  });

  const notifications = useQuery({
    ...notificationsQueries.list(),
  });

  const overview = useQuery({
    ...common,
    ...analyticsQueries.dashboardOverview(),
  });

  const { steps, isLoading: stepsLoading } = useSetupSteps();
  const domainStep = steps.find((s) => s.id === "domain");

  const liveLoops = useMemo(
    () =>
      pickLoops(live.data)
        .map(toLoopRow)
        .filter((r) => r !== null),
    [live.data]
  );

  const items = useMemo(() => {
    const latest = latestUnread.data?.items?.[0];
    const input: TodayInput = {
      unread: {
        count: unreadCount.data?.unreadCount ?? 0,
        latest: latest
          ? {
              id: latest.id,
              from:
                typeof latest.from === "string"
                  ? latest.from
                  : typeof latest.fromEmail === "string"
                    ? latest.fromEmail
                    : undefined,
              snippet:
                typeof latest.snippet === "string" ? latest.snippet : undefined,
            }
          : undefined,
      },
      pausedLoops: pickLoops(paused.data)
        .map(toLoopRow)
        .filter((r) => r !== null)
        .map((r) => ({
          id: r.id,
          name: r.name,
          entries: r.entries + r.optInEmailsSent,
        })),
      campaigns: (campaigns.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        recipients: c.recipients,
        scheduledFor: c.scheduledFor,
      })),
      domainVerified: stepsLoading || !domainStep ? undefined : domainStep.done,
    };
    return todayItems(input);
  }, [
    unreadCount.data,
    latestUnread.data,
    paused.data,
    campaigns.data,
    stepsLoading,
    domainStep,
  ]);

  return {
    items,
    // The list waits for the reads that decide what is on it, so it never
    // jumps from "All clear" to a full list.
    isLoading: unreadCount.isLoading || paused.isLoading || campaigns.isLoading,
    liveLoops,
    liveLoading: live.isLoading,
    lately: (notifications.data ?? []).slice(0, 4),
    latelyLoading: notifications.isLoading,
    overview: overview.data,
  };
}
