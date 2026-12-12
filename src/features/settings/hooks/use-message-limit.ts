"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { MESSAGE_LIMIT_COPY } from "@/settings/constants/message-limit";
import type { FrequencyCapSettings } from "@/settings/contracts";
import { useCanEditOrgSettings } from "@/settings/hooks/use-can-edit-org-settings";
import { useSeededDraft } from "@/settings/hooks/use-seeded-draft";
import {
  messagingSettingsKeys,
  messagingSettingsQueries,
} from "@/settings/messaging-settings.queries";
import { messagingSettingsService } from "@/settings/messaging-settings.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import {
  buildFrequencyCapUpdate,
  EMPTY_FREQUENCY_CAP_DRAFT,
  type FrequencyCapDraft,
  readFrequencyCapForm,
  seedFrequencyCapDraft,
} from "@/settings/utils/frequency-cap-form";

export interface UseMessageLimitResult {
  canEdit: boolean;
  /** Saved limit; null on a backend that does not serve it, undefined while loading. */
  settings: FrequencyCapSettings | null | undefined;
  isPending: boolean;
  isError: boolean;
  /** An older backend without the setting: the card renders nothing. */
  hidden: boolean;
  retry: () => void;
  draft: FrequencyCapDraft;
  patchDraft: (patch: Partial<FrequencyCapDraft>) => void;
  maxValid: boolean;
  daysValid: boolean;
  isValid: boolean;
  isDirty: boolean;
  isSaving: boolean;
  save: () => void;
}

/** Message limit card logic: query, editable draft, validation and save. */
export function useMessageLimit(): UseMessageLimitResult {
  const queryClient = useQueryClient();
  const canEdit = useCanEditOrgSettings();

  const settingsQuery = useQuery({
    ...messagingSettingsQueries.frequencyCap(),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const settings = settingsQuery.data;
  const seedable = settings ?? undefined;
  const { draft, setDraft } = useSeededDraft(
    seedable,
    seedFrequencyCapDraft,
    EMPTY_FREQUENCY_CAP_DRAFT
  );
  const form = readFrequencyCapForm(draft, settings);

  const saveMutation = useMutation({
    mutationFn: () =>
      messagingSettingsService.updateFrequencyCap(
        buildFrequencyCapUpdate(draft.enabled, form)
      ),
    onSuccess: (next) => {
      queryClient.setQueryData(messagingSettingsKeys.frequencyCap(), next);
      toast.success(MESSAGE_LIMIT_COPY.saved);
    },
    onError: (err) =>
      toast.error(errorOrFallback(err, MESSAGE_LIMIT_COPY.saveFailed)),
  });

  return {
    canEdit,
    settings,
    isPending: settingsQuery.isPending,
    isError: settingsQuery.isError,
    hidden: settingsQuery.isSuccess && settings === null,
    retry: useStableCallback(() => {
      settingsQuery.refetch();
    }),
    draft,
    patchDraft: (patch) => setDraft((d) => ({ ...d, ...patch })),
    maxValid: form.maxPerContact !== null,
    daysValid: form.windowDays !== null,
    // With the limit off the boxes are locked and an invalid number is left
    // out of the save, so it cannot block it.
    isValid: !draft.enabled || form.isValid,
    isDirty: form.isDirty,
    isSaving: saveMutation.isPending,
    save: useStableCallback(() => saveMutation.mutate()),
  };
}
