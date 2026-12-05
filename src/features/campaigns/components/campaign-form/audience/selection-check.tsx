import { Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

interface SelectionCheckProps {
  selected: boolean;
}

/** The square check indicator shared by every pickable row. */
export function SelectionCheck({ selected }: SelectionCheckProps) {
  return (
    <span
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded border",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border"
      )}
      aria-hidden="true"
    >
      {selected ? <Icon icon={Tick02Icon} className="size-3.5" /> : null}
    </span>
  );
}
