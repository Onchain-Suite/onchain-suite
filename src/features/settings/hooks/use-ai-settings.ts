"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { AI_SETTINGS_COPY } from "@/settings/constants/ai-settings";
import { useCanEditOrgSettings } from "@/settings/hooks/use-can-edit-org-settings";
import { useSeededDraft } from "@/settings/hooks/use-seeded-draft";
import {
  messagingSettingsKeys,
  messagingSettingsQueries,
} from "@/settings/messaging-settings.queries";
import {
  type AiSettings,
  messagingSettingsService,
} from "@/settings/messaging-settings.service";
import {
  type AiSettingsDraft,
  EMPTY_AI_SETTINGS_DRAFT,
  isAiSettingsDirty,
  seedAiSettingsDraft,
} from "@/settings/utils/ai-settings-form";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface UseAiSettingsResult {
  canEdit: boolean;
  settings: AiSettings | undefined;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
  draft: AiSettingsDraft;
  setEnabled: (enabled: boolean) => void;
  setWho: (who: AiSettings["who"]) => void;
  isDirty: boolean;
  isSaving: boolean;
  save: () => void;
}

/** Intelligence AI card logic: query, editable draft and save. */
export function useAiSettings(): UseAiSettingsResult {
  const queryClient = useQueryClient();
  const canEdit = useCanEditOrgSettings();

  const settingsQuery = useQuery({
    ...messagingSettingsQueries.ai(),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const settings = settingsQuery.data;
  const { draft, setDraft } = useSeededDraft(
    settings,
    seedAiSettingsDraft,
    EMPTY_AI_SETTINGS_DRAFT
  );

  const saveMutation = useMutation({
    mutationFn: () =>
      messagingSettingsService.updateAi({
        enabled: draft.enabled,
        who: draft.who,
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(messagingSettingsKeys.ai(), next);
      toast.success(AI_SETTINGS_COPY.saved);
    },
    onError: (err) =>
      toast.error(errorOrFallback(err, AI_SETTINGS_COPY.saveFailed)),
  });

  return {
    canEdit,
    settings,
    isPending: settingsQuery.isPending,
    isError: settingsQuery.isError,
    retry: useStableCallback(() => {
      settingsQuery.refetch();
    }),
    draft,
    setEnabled: (enabled) => setDraft((d) => ({ ...d, enabled })),
    setWho: useStableCallback((who: AiSettings["who"]) =>
      setDraft((d) => ({ ...d, who }))
    ),
    isDirty: isAiSettingsDirty(draft, settings),
    isSaving: saveMutation.isPending,
    save: useStableCallback(() => saveMutation.mutate()),
  };
}
