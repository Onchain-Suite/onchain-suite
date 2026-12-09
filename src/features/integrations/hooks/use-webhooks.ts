"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { WebhookEndpoint, WebhookStatus } from "../contracts";
import { developerQueries } from "../developer.queries";
import { developerService } from "../developer.service";
import { webhookTestMessage } from "../utils/developer";

interface WebhookStatusChange {
  id: string;
  status: WebhookStatus;
}

const reason = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

/** The workspace's webhook endpoints. */
export function useWebhooks() {
  const { organizationId } = useAccountOrg();
  return useQuery({
    ...developerQueries.webhooks(organizationId),
    enabled: Boolean(organizationId),
  });
}

/** The topics an endpoint can subscribe to. Changes with a deploy, not a click. */
export function useWebhookTopics(enabled: boolean) {
  const { organizationId } = useAccountOrg();
  return useQuery({
    ...developerQueries.topics(organizationId),
    enabled: enabled && Boolean(organizationId),
  });
}

/**
 * What can be done to an endpoint from its page: send a test, pause or resume
 * it, and remove it. Pausing shows at once and rolls back if the save fails.
 */
export function useWebhookActions() {
  const { organizationId } = useAccountOrg();
  const queryClient = useQueryClient();
  const key = developerQueries.webhooks(organizationId).queryKey;
  const orgId = organizationId ?? undefined;
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const test = useMutation({
    mutationFn: (id: string) => developerService.testWebhook(id, orgId),
    onSuccess: (result) => {
      const { tone, text } = webhookTestMessage(result);
      if (tone === "success") toast.success(text);
      else toast.error(text);
    },
    onError: (err) => toast.error(reason(err, "The test did not get through.")),
    // Either way the endpoint's last delivery and failure count have moved.
    onSettled: refresh,
  });

  const setStatus = useMutation({
    mutationFn: (input: WebhookStatusChange) =>
      developerService.updateWebhook(input.id, { status: input.status }, orgId),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<WebhookEndpoint[]>(key);
      queryClient.setQueryData<WebhookEndpoint[]>(key, (list) =>
        list?.map((w) =>
          w.id === input.id
            ? {
                ...w,
                status: input.status,
                // Resuming clears the failure streak, as the backend does.
                failureCount: input.status === "active" ? 0 : w.failureCount,
              }
            : w
        )
      );
      return { before };
    },
    onError: (err, _input, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
      toast.error(reason(err, "Couldn't update the endpoint."));
    },
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (id: string) => developerService.deleteWebhook(id, orgId),
    onSuccess: () => toast.success("Endpoint removed."),
    onError: (err) => toast.error(reason(err, "Couldn't remove the endpoint.")),
    onSettled: refresh,
  });

  return { test, setStatus, remove };
}
