"use client";

import { memo } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type {
  SlackAlertRule,
  SlackAlertTopic,
  SlackChannel,
} from "@/integrations/contracts";
import { SLACK_TOPIC_COPY } from "@/integrations/utils/slack-alerts";

/** Radix Select has no empty value, so "no channel" is this. */
const NONE = "__none";

export interface SlackAlertsTableProps {
  rules: SlackAlertRule[];
  channels: SlackChannel[];
  onChannel: (topic: SlackAlertTopic, channelId: string | null) => void;
  onEnabled: (topic: SlackAlertTopic, enabled: boolean) => void;
  onTest: (channelId: string) => void;
  /** The channel a test is being sent to, to show that row busy. */
  testing: string | null;
}

interface RowProps extends Omit<SlackAlertsTableProps, "rules"> {
  rule: SlackAlertRule;
}

const SlackAlertRow = memo(function SlackAlertRow({
  rule,
  channels,
  onChannel,
  onEnabled,
  onTest,
  testing,
}: RowProps) {
  const copy = SLACK_TOPIC_COPY[rule.topic];
  const channel = rule.channelId;
  return (
    <li className="grid gap-2 border-b border-line-subtle px-3 py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_180px_auto_auto] sm:items-center sm:gap-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{copy.label}</div>
        <div className="text-xs text-muted-foreground">{copy.when}</div>
      </div>
      <Select
        value={channel ?? NONE}
        onValueChange={(v) => onChannel(rule.topic, v === NONE ? null : v)}
      >
        <SelectTrigger
          size="sm"
          aria-label={`Channel for ${copy.label}`}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No channel</SelectItem>
          {channels.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.isPrivate ? `${c.name} (private)` : `#${c.name}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Switch
        aria-label={`Post ${copy.label} alerts`}
        checked={rule.enabled}
        disabled={!channel}
        onCheckedChange={(v) => onEnabled(rule.topic, v)}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={!channel || testing === channel}
        aria-label={`Send a test ${copy.label} alert`}
        onClick={() => channel && onTest(channel)}
      >
        {testing === channel && channel ? "Sending…" : "Send test"}
      </Button>
    </li>
  );
});

/** One row per alert topic: where it posts, whether it is on, and a test. */
export function SlackAlertsTable({ rules, ...rest }: SlackAlertsTableProps) {
  return (
    <ul
      aria-label="Slack alerts"
      className="overflow-hidden rounded-xl border border-line-subtle bg-card"
    >
      {rules.map((rule) => (
        <SlackAlertRow key={rule.topic} rule={rule} {...rest} />
      ))}
    </ul>
  );
}
