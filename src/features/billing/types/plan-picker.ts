import type { CurrentPlanSize } from "../utils/plan-change";

export type PaymentMethod = "card" | "crypto";
export type PlanSelection = "suite" | "send" | "payg";

/** One allowance row: label, then the value shown beside it. */
export type AllowanceRow = [label: string, value: string];

export interface PlanLine {
  id: PlanSelection;
  name: string;
  sub: string;
}

export interface PaymentMethodOption {
  key: PaymentMethod;
  label: string;
}

export interface PlanPickerProps {
  /** Slug/name pre-selected on mount. */
  initialPlan?: string;
  /** The org's current plan name (marks it and disables re-buying it). */
  currentPlan?: string;
  submitLabel?: string;
  /** The size paid for now, so a different size in the same tier can be bought. */
  current?: CurrentPlanSize;
  /** Fired after PAYG start / checkout launch. */
  onCompleted?: (planSlug: string) => void;
  onBack?: () => void;
}
