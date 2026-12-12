import {
  ArrowUpRight01Icon,
  CreditCardIcon as CreditCardGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import ChangePlanDialog from "./change-plan-dialog";
import { useBillingPortal } from "@/settings/hooks/use-billing-portal";

const ArrowUpRightIcon = hugeicon(ArrowUpRight01Icon, "ArrowUpRightIcon");
const CreditCardIcon = hugeicon(CreditCardGlyph, "CreditCardIcon");

export interface PlanUsageActionsProps {
  /** Undefined when the plan is unknown. */
  planName?: string;
}

/** Manage billing (the Stripe portal) and Change plan (the plan picker). */
export function PlanUsageActions({ planName }: PlanUsageActionsProps) {
  const portal = useBillingPortal();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={portal.open}
        disabled={portal.isOpening}
      >
        <CreditCardIcon aria-hidden="true" className="mr-1.5 h-4 w-4" />
        {portal.isOpening ? "Opening…" : "Manage billing"}
      </Button>
      <ChangePlanDialog
        currentPlan={planName}
        trigger={
          <Button variant="outline" size="sm">
            <ArrowUpRightIcon aria-hidden="true" className="mr-1.5 h-4 w-4" />
            Change plan
          </Button>
        }
      />
    </div>
  );
}
