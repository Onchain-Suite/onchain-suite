import { queryOptions } from "@tanstack/react-query";

import { googleLeadAdsService } from "./google-lead-ads.service";
import { slackService } from "./slack.service";

/** Every app read (the apps in Sources), under one prefix (Slack, Google Lead Ads). */
const APPS_PREFIX = ["organization", "integrations", "apps"] as const;

export const appsKeys = {
  all: APPS_PREFIX,
  slackChannels: (orgId: string | null) =>
    [...APPS_PREFIX, "slack", "channels", orgId] as const,
  slackAlerts: (orgId: string | null) =>
    [...APPS_PREFIX, "slack", "alerts", orgId] as const,
  leadAdsEndpoint: (orgId: string | null) =>
    [...APPS_PREFIX, "google-lead-ads", "endpoint", orgId] as const,
  leadAdsForms: (orgId: string | null) =>
    [...APPS_PREFIX, "google-lead-ads", "forms", orgId] as const,
  canvaDesigns: (orgId: string | null, query: string) =>
    [...APPS_PREFIX, "canva", "designs", orgId, { query }] as const,
  figmaFrames: (orgId: string | null, fileUrl: string) =>
    [...APPS_PREFIX, "figma", "frames", orgId, { fileUrl }] as const,
};

/** A missing route (NOT_DEPLOYED) is final, and a 4xx will not fix itself on
 *  retry, so these never retry; the global defaults cover the rest. */
export const appsQueries = {
  slackChannels: (orgId: string | null) =>
    queryOptions({
      queryKey: appsKeys.slackChannels(orgId),
      queryFn: ({ signal }) =>
        slackService.channels(signal, orgId ?? undefined),
      retry: false,
      staleTime: 5 * 60_000,
    }),
  slackAlerts: (orgId: string | null) =>
    queryOptions({
      queryKey: appsKeys.slackAlerts(orgId),
      queryFn: ({ signal }) => slackService.alerts(signal, orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    }),
  leadAdsEndpoint: (orgId: string | null) =>
    queryOptions({
      queryKey: appsKeys.leadAdsEndpoint(orgId),
      queryFn: ({ signal }) =>
        googleLeadAdsService.endpoint(signal, orgId ?? undefined),
      retry: false,
      staleTime: 30_000,
    }),
  leadAdsForms: (orgId: string | null) =>
    queryOptions({
      queryKey: appsKeys.leadAdsForms(orgId),
      queryFn: ({ signal }) =>
        googleLeadAdsService.forms(signal, orgId ?? undefined),
      retry: false,
      staleTime: 60_000,
    }),
};
