"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { DeliveryOutcome } from "../contracts";
import { developerKeys, developerQueries } from "../developer.queries";
import { webhookTestMessage } from "../utils/developer";
import { webhookDeliveriesService } from "../webhook-deliveries.service";

const reason = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

/** Delivery health per endpoint over the last day, for the board. */
export function useWebhookStats(enabled = true) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    ...developerQueries.stats(organizationId),
    enabled: enabled && Boolean(organizationId),
  });
}

/** One endpoint's newest delivery attempts, optionally only one outcome. */
export function useWebhookDeliveries(
  endpointId: string | null,
  outcome: DeliveryOutcome | null
) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    ...developerQueries.deliveries(organizationId, endpointId ?? "", outcome),
    enabled: Boolean(organizationId && endpointId),
  });
}

/**
 * Send one logged delivery again. Either way the log, the endpoint's last
 * delivery and the board's health have moved, so all three refresh.
 */
export function useReplayDelivery(endpointId: string) {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (attemptId: string) =>
      webhookDeliveriesService.replay(
        endpointId,
        attemptId,
        organizationId ?? undefined
      ),
    onSuccess: (result) => {
      const { tone, text } = webhookTestMessage(result);
      const message = text.replace(/^Test delivered/, "Replayed");
      if (tone === "success") toast.success(message);
      else toast.error(message);
    },
    onError: (err) => toast.error(reason(err, "The replay did not go out.")),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: developerKeys.webhooks(organizationId),
      }),
  });
}

/**
 * Replace an endpoint's signing secret. The new `whsec_…` is in the mutation's
 * data, once: the dialog that called it shows it before it is gone.
 */
export function useRollWebhookSecret(endpointId: string) {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      webhookDeliveriesService.rollSecret(
        endpointId,
        organizationId ?? undefined
      ),
    onError: (err) => toast.error(reason(err, "Couldn't roll the secret.")),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: developerKeys.webhooks(organizationId),
      }),
  });
}
