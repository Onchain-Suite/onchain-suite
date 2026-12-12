"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { CARD_POLL_GIVE_UP_MS } from "@/settings/constants/card-on-file";

export interface CardSaveWatchParams {
  /** The card read is being repeated, waiting for the saved card. */
  waiting: boolean;
  /** A card saved with us has appeared. */
  hasCard: boolean;
  /** Ends the waiting (the card arrived, or the time is up). */
  stopWaiting: () => void;
}

/**
 * While waiting for the card Stripe's webhook writes: confirms it once it
 * appears, and gives up after a while with a softer message. Either way the
 * waiting stops, and only one of the two toasts is ever shown.
 */
export function useCardSaveWatch({
  waiting,
  hasCard,
  stopWaiting,
}: CardSaveWatchParams): void {
  const notified = useRef(false);

  useEffect(() => {
    if (!waiting) return;
    if (hasCard) {
      if (!notified.current) {
        notified.current = true;
        toast.success("Card saved.");
      }
      stopWaiting();
      return;
    }
    const timer = setTimeout(() => {
      stopWaiting();
      if (!notified.current) {
        notified.current = true;
        toast.message("Card saved - it may take a moment to appear here.");
      }
    }, CARD_POLL_GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [waiting, hasCard, stopWaiting]);
}
