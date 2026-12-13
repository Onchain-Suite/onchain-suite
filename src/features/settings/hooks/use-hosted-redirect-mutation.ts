"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

/** What a call that opens a hosted page answers with. */
export interface HostedUrlResponse {
  url?: string | null;
}

export interface HostedRedirectParams {
  mutationFn: () => Promise<HostedUrlResponse>;
  /** Shown when the call succeeded but returned no page to go to. */
  missingUrlMessage: string;
  /** Shown when the call failed with something that is not an Error. */
  errorFallback: string;
}

/**
 * A mutation that asks the backend for a hosted page (Stripe setup, portal,
 * renewal) and sends the browser there. No URL or a failure is a toast; the
 * browser is only ever sent to a URL the backend returned.
 */
export function useHostedRedirectMutation({
  mutationFn,
  missingUrlMessage,
  errorFallback,
}: HostedRedirectParams) {
  return useMutation({
    mutationFn,
    onSuccess: ({ url }) => {
      if (url) {
        window.location.assign(url);
        return;
      }
      toast.error(missingUrlMessage);
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : errorFallback),
  });
}
