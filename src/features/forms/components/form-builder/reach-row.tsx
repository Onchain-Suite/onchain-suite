import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

interface ReachRowProps {
  on: boolean;
  yes: string;
  no: string;
}

export function ReachRow({ on, yes, no }: ReachRowProps) {
  return (
    <p
      className={cn(
        "flex items-center gap-1.5",
        on ? "text-link" : "text-muted-foreground"
      )}
    >
      <Icon icon={on ? Tick02Icon : Cancel01Icon} className="size-3.5" />
      {on ? yes : no}
    </p>
  );
}
