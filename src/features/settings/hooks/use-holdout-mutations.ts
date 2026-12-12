import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { campaignKeys } from "@/campaigns";
import { HOLDOUT_MESSAGES } from "@/settings/constants/holdout";
import {
  type HoldoutPolicy,
  holdoutQueries,
  holdoutService,
} from "@/settings/holdout.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import {
  draftToUpdateBody,
  type HoldoutDraft,
} from "@/settings/utils/holdout-draft";

export interface HoldoutMutations {
  save: (draft: HoldoutDraft) => void;
  rotate: () => void;
  saving: boolean;
  rotating: boolean;
}

/** Save the policy and rotate its seed; both write the result to the cache. */
export function useHoldoutMutations(): HoldoutMutations {
  const queryClient = useQueryClient();

  const onSaved = async (next: HoldoutPolicy, message: string) => {
    queryClient.setQueryData(holdoutQueries.settings().queryKey, next);
    // The launch estimate subtracts the holdout, so refresh campaign data.
    await queryClient.invalidateQueries({ queryKey: campaignKeys.all });
    toast.success(message);
  };

  const saveMutation = useMutation({
    mutationFn: (draft: HoldoutDraft) =>
      holdoutService.updateSettings(draftToUpdateBody(draft)),
    onSuccess: (next) => onSaved(next, HOLDOUT_MESSAGES.saved),
    onError: (err) =>
      toast.error(errorOrFallback(err, HOLDOUT_MESSAGES.saveFailed)),
  });

  const rotateMutation = useMutation({
    mutationFn: () => holdoutService.updateSettings({ rotateSeed: true }),
    onSuccess: (next) => onSaved(next, HOLDOUT_MESSAGES.rotated),
    onError: (err) =>
      toast.error(errorOrFallback(err, HOLDOUT_MESSAGES.rotateFailed)),
  });

  return {
    save: saveMutation.mutate,
    rotate: () => rotateMutation.mutate(),
    saving: saveMutation.isPending,
    rotating: rotateMutation.isPending,
  };
}
