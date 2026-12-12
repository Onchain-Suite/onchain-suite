"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { BILLING_TAB_HREF } from "@/settings/constants/billing";

/**
 * On return from Stripe's hosted card page: says so when the setup was
 * abandoned (`?card=cancelled`), and strips the `?card=` marker so a refresh
 * does not replay the toast or the polling. The ref keeps the toast to one
 * under StrictMode's double invoke.
 */
export function useCardReturnNotice(returnedCard: string | null): void {
  const router = useRouter();
  const notified = useRef(false);

  useEffect(() => {
    if (!returnedCard) return;
    router.replace(BILLING_TAB_HREF, { scroll: false });
    if (returnedCard === "cancelled" && !notified.current) {
      notified.current = true;
      toast.message("Card setup cancelled.");
    }
  }, [returnedCard, router]);
}
