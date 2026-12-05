import { CoreCapabilities } from "./core-capabilities";
import { IncludedRows } from "./included-rows";
import { PAYG_INCLUDED } from "@/billing/constants/plan-picker";

/** Pay-as-you-go: the metered $0 entry, no sizing. */
export function PaygCard() {
  return (
    <div className="mt-5 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-foreground">
          $0
        </span>
        <span className="text-sm text-muted-foreground">/mo + usage</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Every capability, metered at list price. Prepaid wallet, $10 minimum
        top-up. Free until you import contacts.
      </p>
      <div className="mt-5 border-t border-border pt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Pay-as-you-go includes
        </p>
        <IncludedRows rows={PAYG_INCLUDED} />
        <CoreCapabilities />
      </div>
    </div>
  );
}
