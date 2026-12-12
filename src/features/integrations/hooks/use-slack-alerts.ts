"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { appsQueries } from "../apps.queries";
import type {
  SlackAlertRule,
  SlackAlerts,
  SlackAlertTopic,
} from "../contracts";
import { slackService } from "../slack.service";
import { updateRule } from "../utils/slack-alerts";

export interface SlackRuleChange {
  topic: SlackAlertTopic;
  patch: Partial<Omit<SlackAlertRule, "topic">>;
}

/**
 * Slack's channels and alert rules, read once the app is connected. A rule
 * change shows at once (optimistic), is saved as the whole rule set, and
 * rolls back with the error if the save fails.
 */
export function useSlackAlerts(orgId: string | null, connected: boolean) {
  const qc = useQueryClient();
  const enabled = connected && Boolean(orgId);
  const alertsOpts = appsQueries.slackAlerts(orgId);
  const alerts = useQuery({ ...alertsOpts, enabled });
  const channels = useQuery({ ...appsQueries.slackChannels(orgId), enabled });

  const change = useMutation({
    mutationFn: (rules: SlackAlertRule[]) =>
      slackService.saveAlerts(rules, orgId ?? undefined),
    onMutate: async (rules) => {
      await qc.cancelQueries({ queryKey: alertsOpts.queryKey });
      const prev = qc.getQueryData<SlackAlerts>(alertsOpts.queryKey);
      qc.setQueryData<SlackAlerts>(alertsOpts.queryKey, (cur) => ({
        team: cur?.team ?? null,
        rules,
      }));
      return { prev };
    },
    onError: (_e, _rules, ctx) => {
      if (ctx?.prev) qc.setQueryData(alertsOpts.queryKey, ctx.prev);
    },
    onSuccess: (saved) => qc.setQueryData(alertsOpts.queryKey, saved),
  });

  /** Applies one topic's change on top of what is on screen now. */
  const setRule = (
    { topic, patch }: SlackRuleChange,
    onError?: (e: Error) => void
  ) => {
    const current = qc.getQueryData<SlackAlerts>(alertsOpts.queryKey);
    if (!current) return;
    change.mutate(updateRule(current.rules, topic, patch), { onError });
  };

  const test = useMutation({
    mutationFn: (channelId: string) =>
      slackService.test(channelId, orgId ?? undefined),
  });

  return { alerts, channels, setRule, saving: change.isPending, test };
}
