"use client";

import { useCheckoutReturnNotice } from "@/settings/hooks/use-checkout-return-notice";

/** Says what happened on return from a payment page. Renders nothing. */
export function CheckoutReturnToast() {
  useCheckoutReturnNotice();
  return null;
}
