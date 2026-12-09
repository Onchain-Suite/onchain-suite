import { Badge } from "@/components/ui/badge";

import type { ChannelReadinessStatus } from "../types/channel";
import type { StatusBadgeStyle } from "../types/status-badge";

const STATUS: Record<ChannelReadinessStatus, StatusBadgeStyle> = {
  connected: {
    label: "Connected",
    cls: "border-success/30 text-success",
  },
  pending: {
    label: "Waiting",
    cls: "border-warning/40 text-warning",
  },
  none: { label: "Not set up", cls: "text-muted-foreground" },
  unknown: { label: "Unknown", cls: "text-muted-foreground" },
};

/** Whether a channel can send right now, as one word. */
export function ChannelStatusBadge({
  status,
}: {
  status: ChannelReadinessStatus;
}) {
  return (
    <Badge variant="outline" className={STATUS[status].cls}>
      {STATUS[status].label}
    </Badge>
  );
}
