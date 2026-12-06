import { queryOptions } from "@tanstack/react-query";

import { campaignsService } from "./campaigns.service";

/** The list endpoint is read once for the whole feature: 200 rows, page 1. */
const LIST_PARAMS = { page: 1, limit: 200 } as const;

/**
 * Keys for the campaigns API. Every key sits under `["campaigns", ...]`, so
 * `campaignKeys.all` invalidates the whole family. Shapes match the inline
 * literals they replace.
 */
export const campaignKeys = {
  all: ["campaigns"] as const,
  list: () => ["campaigns", "list"] as const,
  detail: (id: string) => ["campaigns", "detail", id] as const,
  activity: (id: string) => ["campaigns", "detail", id, "activity"] as const,
  analytics: (id: string) => ["campaigns", "analytics", id] as const,
  lift: (id: string) => ["campaigns", "lift", id] as const,
  goal: (id: string | undefined) => ["campaigns", "goal", id] as const,
  preview: (id: string, templateId: string) =>
    ["campaigns", "preview", id, templateId] as const,
  channelConnections: () => ["campaigns", "channel-connections"] as const,
  memberAccess: (organizationId: string | null, userId: string | undefined) =>
    ["campaigns", "member-access", organizationId, userId] as const,
  sendPreflight: (id: string) => ["campaigns", id, "send-preflight"] as const,
  channelReport: (id: string) => ["campaigns", id, "channel-report"] as const,
  realAccounts: (id: string) => ["campaigns", id, "real-accounts"] as const,
  dmPreflight: (
    id: string | null | undefined,
    channel: string | null | undefined
  ) => ["campaigns", id, "dm-preflight", channel] as const,
  editorContent: (id: string) => ["campaigns", "editor-content", id] as const,
  /** Prefix of every key that starts with the campaign id. */
  byId: (id: string) => ["campaigns", id] as const,
};

export const campaignQueries = {
  list: () =>
    queryOptions({
      queryKey: campaignKeys.list(),
      queryFn: () => campaignsService.listCampaigns(LIST_PARAMS),
    }),

  detail: (id: string) =>
    queryOptions({
      queryKey: campaignKeys.detail(id),
      queryFn: () => campaignsService.getCampaign(id),
    }),

  activity: (id: string) =>
    queryOptions({
      queryKey: campaignKeys.activity(id),
      queryFn: () => campaignsService.getActivity(id),
    }),

  analytics: (id: string) =>
    queryOptions({
      queryKey: campaignKeys.analytics(id),
      queryFn: () => campaignsService.getAnalytics(id),
    }),

  lift: (id: string) =>
    queryOptions({
      queryKey: campaignKeys.lift(id),
      queryFn: () => campaignsService.getCampaignLift(id),
    }),

  channelConnections: () =>
    queryOptions({
      queryKey: campaignKeys.channelConnections(),
      queryFn: () => campaignsService.getChannelConnections(),
    }),

  sendPreflight: (id: string) =>
    queryOptions({
      queryKey: campaignKeys.sendPreflight(id),
      queryFn: () => campaignsService.getSendPreflight(id),
    }),
};
