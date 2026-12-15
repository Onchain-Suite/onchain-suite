import { Badge } from "@/components/reui/badge";

export interface ConnectedHeaderProps {
  /** "Meta Lead Ads", "Calendly". */
  name: string;
  /** The account that connected, when the server knows it. */
  account: string | null;
  /** One line of activity: "42 leads, last 3h ago". */
  activity: string;
  /** Shows "Reconnect needed" instead of "Connected". */
  needsReconnect?: boolean;
}

/** Who connected the app, its state, and what has arrived so far. */
export function ConnectedHeader({
  name,
  account,
  activity,
  needsReconnect = false,
}: ConnectedHeaderProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-foreground">
          {account ? `Connected as ${account}` : `${name} connected`}
        </span>
        <Badge
          variant={needsReconnect ? "warning-light" : "success-light"}
          radius="full"
        >
          {needsReconnect ? "Reconnect needed" : "Connected"}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">{activity}</p>
    </div>
  );
}
