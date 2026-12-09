import { Badge, type BadgeProps } from "@/components/reui/badge";

import type { ChannelReadinessStatus } from "../types/channel";

interface StatusStyle {
  label: string;
  variant: BadgeProps["variant"];
}

const STATUS: Record<ChannelReadinessStatus, StatusStyle> = {
  connected: { label: "Connected", variant: "success-light" },
  pending: { label: "Waiting", variant: "warning-light" },
  none: { label: "Not set up", variant: "outline" },
  unknown: { label: "Unknown", variant: "outline" },
};

/** Whether a channel can send right now, as one word. */
export function ChannelStatusBadge({
  status,
}: {
  status: ChannelReadinessStatus;
}) {
  return (
    <Badge variant={STATUS[status].variant} radius="full">
      {STATUS[status].label}
    </Badge>
  );
}
