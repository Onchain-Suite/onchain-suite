import type { ChannelReadinessStatus } from "../types/channel";
import { Badge } from "@/shared/components/ui/badge";

const STATUS: Record<ChannelReadinessStatus, { label: string; cls: string }> = {
  connected: {
    label: "Connected",
    cls: "border-success/30 text-success",
  },
  pending: {
    label: "Waiting",
    cls: "border-warning/40 text-warning",
  },
  none: { label: "Not set up", cls: "text-muted-foreground" },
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
