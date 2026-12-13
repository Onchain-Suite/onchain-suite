import { cn } from "@/lib/utils";

import { avatarInitial } from "@/settings/utils/team-roster";

interface TeamPersonProps {
  /** The text the avatar's initial is taken from. */
  initialFrom: string;
  title: string;
  subtitle: string;
  /** A pending invite: the avatar initial is muted. */
  muted?: boolean;
}

/** The avatar, title and subtitle at the start of a roster row. */
export function TeamPerson({
  initialFrom,
  title,
  subtitle,
  muted,
}: TeamPersonProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium",
          muted ? "text-muted-foreground" : "text-foreground"
        )}
      >
        {avatarInitial(initialFrom)}
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">
          {title}
        </div>
        <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
      </div>
    </div>
  );
}
