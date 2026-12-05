import { Tick02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { CORE_CAPABILITIES } from "@/billing/constants/plan-picker";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

/** The "included on every tier" capability list (Forms among them). */
export function CoreCapabilities() {
  return (
    <div className="mt-4 border-t border-border pt-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Included on every tier
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {CORE_CAPABILITIES.map((c) => (
          <li
            key={c}
            className="flex items-center gap-1.5 text-xs text-foreground"
          >
            <CheckIcon
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-primary"
            />
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}
