import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";

import { useSenderListInvalidate } from "./use-sender-list-invalidate";
import { senderIdentitiesService } from "@/settings/sender-identities.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface SenderRowActions {
  makeDefault: (id: string) => void;
  recheck: (id: string) => void;
  /** `onSuccess` runs once the sender is gone and the list re-read. */
  remove: (id: string, options?: { onSuccess?: () => void }) => void;
  makeDefaultPending: boolean;
  recheckPending: boolean;
  removePending: boolean;
}

/** Make default, recheck and remove: each re-reads the list when it lands. */
export function useSenderRowActions(
  organizationId: string | null
): SenderRowActions {
  const invalidate = useSenderListInvalidate(organizationId);
  const org = organizationId ?? undefined;

  const defaultMutation = useMutation({
    mutationFn: (id: string) =>
      senderIdentitiesService.setDefaultSenderIdentity(id, org),
    onSuccess: async () => {
      await invalidate();
      toast.success("Default sender updated");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to set default")),
  });

  const recheckMutation = useMutation({
    mutationFn: (id: string) =>
      senderIdentitiesService.recheckSenderIdentity(id, org),
    onSuccess: async () => {
      await invalidate();
      toast.success("Recheck started");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to recheck")),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) =>
      senderIdentitiesService.deleteSenderIdentity(id, org),
    onSuccess: async () => {
      await invalidate();
      toast.success("Sender removed");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to remove sender")),
  });

  const makeDefault = defaultMutation.mutate;
  const recheck = recheckMutation.mutate;
  const remove = removeMutation.mutate;
  const makeDefaultPending = defaultMutation.isPending;
  const recheckPending = recheckMutation.isPending;
  const removePending = removeMutation.isPending;

  return useMemo(
    () => ({
      makeDefault,
      recheck,
      remove,
      makeDefaultPending,
      recheckPending,
      removePending,
    }),
    [
      makeDefault,
      recheck,
      remove,
      makeDefaultPending,
      recheckPending,
      removePending,
    ]
  );
}
