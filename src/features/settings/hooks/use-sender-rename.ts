import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { useSenderListInvalidate } from "./use-sender-list-invalidate";
import { campaignKeys } from "@/campaigns";
import type { SenderIdentity } from "@/settings/contracts";
import { senderIdentitiesService } from "@/settings/sender-identities.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

/** The row being renamed and the in-progress name. */
export interface SenderRenameDraft {
  id: string;
  name: string;
}

export interface SenderRenameControls {
  start: (sender: SenderIdentity) => void;
  change: (id: string, name: string) => void;
  submit: () => void;
  cancel: () => void;
  pending: boolean;
}

export interface SenderRename {
  /** At most one row is renamed at a time; null when none is. */
  renaming: SenderRenameDraft | null;
  controls: SenderRenameControls;
}

/**
 * Inline rename of one sender at a time: inline rather than a dialog, since
 * it is one short field and the list is the context.
 */
export function useSenderRename(organizationId: string | null): SenderRename {
  const queryClient = useQueryClient();
  const invalidate = useSenderListInvalidate(organizationId);
  const [renaming, setRenaming] = useState<SenderRenameDraft | null>(null);

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: SenderRenameDraft) =>
      senderIdentitiesService.renameSenderIdentity(
        id,
        name,
        organizationId ?? undefined
      ),
    onSuccess: async () => {
      await invalidate();
      setRenaming(null);
      // Campaigns that inherit this name render it fresh, so their cached
      // content is stale the moment this succeeds.
      await queryClient.invalidateQueries({ queryKey: campaignKeys.all });
      toast.success("Sender name updated");
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, "Failed to rename sender")),
  });

  const start = useStableCallback((sender: SenderIdentity) =>
    setRenaming({ id: sender.id, name: sender.name ?? "" })
  );
  const change = useStableCallback((id: string, name: string) =>
    setRenaming({ id, name })
  );
  const submit = useStableCallback(() => {
    if (renaming) renameMutation.mutate(renaming);
  });
  const cancel = useStableCallback(() => setRenaming(null));
  const pending = renameMutation.isPending;

  const controls = useMemo(
    () => ({ start, change, submit, cancel, pending }),
    [start, change, submit, cancel, pending]
  );
  return { renaming, controls };
}
