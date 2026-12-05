import { CreditCardIcon, Wallet01Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import { PAYMENT_METHODS } from "@/billing/constants/plan-picker";
import type { PaymentMethod } from "@/billing/types/plan-picker";

const CardGlyph = hugeicon(CreditCardIcon, "CreditCardIcon");
const WalletGlyph = hugeicon(Wallet01Icon, "WalletIcon");

const METHOD_ICONS: Record<PaymentMethod, typeof CardGlyph> = {
  card: CardGlyph,
  crypto: WalletGlyph,
};

interface PaymentMethodToggleProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
}

/** "Pay with" toggle; only rendered while crypto checkout is enabled. */
export const PaymentMethodToggle = memo(function PaymentMethodToggle({
  value,
  onChange,
}: PaymentMethodToggleProps) {
  return (
    <div className="mb-5 flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Pay with</span>
      <div
        role="group"
        aria-label="Payment method"
        className="inline-flex rounded-lg border border-border bg-card p-1"
      >
        {PAYMENT_METHODS.map((m) => {
          const active = value === m.key;
          const MethodIcon = METHOD_ICONS[m.key];
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(m.key)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MethodIcon aria-hidden="true" className="h-4 w-4" />
              {m.label}
            </button>
          );
        })}
      </div>
    </div>
  );
});
