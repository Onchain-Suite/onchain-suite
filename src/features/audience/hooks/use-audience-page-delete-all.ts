"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { audienceKeys } from "../audience.queries";
import { audienceService } from "../audience.service";
import {} from "../constants/audience-page";
import { describeDeleteAllError } from "../utils/audience-page-messages";

interface UseAudiencePageDeleteAllParams {
  total: number;
  onDeleted: () => void;
}

/**
 * Delete-all-contacts (OWNER/ADMIN). The backend requires the exact current
 * count, so the call can't fire from a stale tab.
 */
export function useAudiencePageDeleteAll({
  total,
  onDeleted,
}: UseAudiencePageDeleteAllParams) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => audienceService.deleteAllProfiles(total),
    onSuccess: (res) => {
      setOpen(false);
      toast.success(`Deleted ${res?.deleted ?? total} contacts.`);
      onDeleted();
      queryClient.invalidateQueries({ queryKey: audienceKeys.all });
    },
    onError: (e) => {
      const failure = describeDeleteAllError(e);
      if (failure.countMismatch) {
        queryClient.invalidateQueries({ queryKey: audienceKeys.overviewAll() });
        setOpen(false);
      }
      toast.error(failure.message);
    },
  });

  const openDialog = useStableCallback(() => setOpen(true));
  const confirm = useStableCallback(() => mutation.mutate());

  return {
    open,
    onOpenChange: setOpen,
    openDialog,
    confirm,
    pending: mutation.isPending,
  };
}
