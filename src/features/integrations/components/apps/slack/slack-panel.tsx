"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { AppDisconnect } from "../app-disconnect";
import { NotAvailable } from "../not-available";
import { SlackAlertsTable } from "./slack-alerts-table";
import { OauthConnectPanel } from "@/integrations/components/connect/oauth-connect-panel";
import { useConnection } from "@/integrations/hooks/use-connections";
import { useSlackAlerts } from "@/integrations/hooks/use-slack-alerts";
import {
  isNotConnected,
  isNotDeployed,
  isReconnectRequired,
} from "@/integrations/utils/connection-errors";
import { connectionLabel } from "@/integrations/utils/connections";
import { APPS_RETURN_TO } from "@/integrations/utils/oauth-return";
import { slackTestMessage } from "@/integrations/utils/slack-alerts";

const SLACK = { id: "slack", label: "Slack" } as const;

/**
 * Slack: connect by OAuth, then pick a channel per alert topic. Every change
 * saves on its own and shows straight away; a failed save puts it back.
 */
export function SlackPanel() {
  const { connection, isLoading, organizationId } = useConnection("slack");

  if (isLoading) return <Skeleton className="h-28 w-full rounded-xl" />;
  if (!connection) {
    return (
      <OauthConnectPanel
        def={SLACK}
        orgId={organizationId}
        returnTo={APPS_RETURN_TO}
      />
    );
  }
  return (
    <SlackAlerts
      orgId={organizationId}
      fallbackTeam={connectionLabel(connection)}
    />
  );
}

interface SlackAlertsProps {
  orgId: string | null;
  fallbackTeam: string | null;
}

function SlackAlerts({ orgId, fallbackTeam }: SlackAlertsProps) {
  const { alerts, channels, setRule, test } = useSlackAlerts(orgId, true);
  const [testing, setTesting] = useState<string | null>(null);

  const error = alerts.error ?? channels.error;
  if (error && isNotDeployed(error))
    return <NotAvailable name="Slack alerts" />;
  // Not connected after all, or Slack rejected the token: connect again,
  // which is a state to act on, not an error.
  if (error && (isNotConnected(error) || isReconnectRequired(error))) {
    return (
      <div className="flex flex-col gap-3">
        {isReconnectRequired(error) ? (
          <p className="text-sm text-muted-foreground">
            Slack stopped accepting this connection. Reconnect Slack to keep
            alerts posting; your channel choices are kept.
          </p>
        ) : null}
        <OauthConnectPanel
          def={SLACK}
          orgId={orgId}
          returnTo={APPS_RETURN_TO}
        />
      </div>
    );
  }

  const team = alerts.data?.team ?? fallbackTeam;
  const failed = (e: Error) =>
    toast.error(`Couldn't save that change. ${e.message}`);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-foreground">
          {team ? `Connected to ${team}` : "Slack connected"}
        </span>
        <Badge variant="success-light" radius="full">
          Connected
        </Badge>
        <span className="ml-auto">
          <AppDisconnect
            id="slack"
            name="Slack"
            consequence="Alerts stop posting to Slack. Your channel choices are kept if you connect again."
          />
        </span>
      </div>

      <p className="text-sm text-muted-foreground">
        Pick a channel for each alert you want. For a private channel, invite
        the app there first.
      </p>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : !alerts.data || !channels.data ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : (
        <SlackAlertsTable
          rules={alerts.data.rules}
          channels={channels.data}
          testing={testing}
          onChannel={(topic, channelId) =>
            setRule({ topic, patch: { channelId } }, failed)
          }
          onEnabled={(topic, enabled) =>
            setRule({ topic, patch: { enabled } }, failed)
          }
          onThreshold={(topic, threshold, onError) =>
            setRule({ topic, patch: { threshold } }, onError)
          }
          onTest={(channelId) => {
            setTesting(channelId);
            test.mutate(channelId, {
              onSuccess: (r) =>
                r.ok
                  ? toast.success(slackTestMessage(r))
                  : toast.error(slackTestMessage(r)),
              onError: (e) => toast.error(e.message),
              onSettled: () => setTesting(null),
            });
          }}
        />
      )}
    </div>
  );
}
