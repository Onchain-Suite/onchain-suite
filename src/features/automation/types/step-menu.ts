import type { ReactNode } from "react";

export interface StepMenuItem {
  id: string;
  label: string;
  hint: string;
  icon: ReactNode;
  /** Shown instead of the hint, and the option can't be picked. */
  disabledReason?: string;
}

export interface StepMenuGroup {
  label: string;
  items: StepMenuItem[];
}
