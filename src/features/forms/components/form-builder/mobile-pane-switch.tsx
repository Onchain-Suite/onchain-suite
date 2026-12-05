import { cn } from "@/lib/utils";

import { MOBILE_PANES } from "@/forms/constants/form-builder";
import type { MobilePane } from "@/forms/types/form-builder";

interface MobilePaneSwitchProps {
  pane: MobilePane;
  onPane: (pane: MobilePane) => void;
}

/** Mobile-only Edit/Preview switch: the aside + preview can't share a phone
 *  width, so show one at a time. Hidden from lg up where both fit. */
export function MobilePaneSwitch({ pane, onPane }: MobilePaneSwitchProps) {
  return (
    <div className="flex shrink-0 gap-1 border-b border-border p-2 lg:hidden">
      {MOBILE_PANES.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPane(p)}
          className={cn(
            "flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-colors",
            pane === p
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          )}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
