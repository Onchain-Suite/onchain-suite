import { ShieldCheckIcon as ShieldCheckGlyph } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");

/** What happens past the allowance: usage bills from the prepaid wallet. */
export function PlanOverageNotice() {
  return (
    <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-6 text-muted-foreground">
      <ShieldCheckIcon
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
      />
      <p>
        Running out never cuts you off. Past the allowance - or past expiry -
        usage bills from your prepaid wallet at the rates below. Renewal
        reminders go out 4, 2, 1 days before expiry.
      </p>
    </div>
  );
}
