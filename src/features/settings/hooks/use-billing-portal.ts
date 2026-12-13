"use client";

import { useState } from "react";
import { toast } from "sonner";

import { billingService } from "@/billing";

/**
 * Opens the Stripe Customer Portal, where the customer cancels, swaps card, or
 * views invoices. The backend derives the return URL from the request Origin,
 * so it comes back to this billing page. `isOpening` is a plain flag set in the
 * click's own batch, so a double click opens one portal.
 */
export function useBillingPortal() {
  const [isOpening, setIsOpening] = useState(false);

  const open = async () => {
    if (isOpening) return;
    setIsOpening(true);
    try {
      const { url } = await billingService.billingPortal();
      if (url) {
        window.location.assign(url);
        return;
      }
      toast.error("Couldn't open billing management. Please try again.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't open billing management."
      );
    } finally {
      setIsOpening(false);
    }
  };

  return { isOpening, open };
}
