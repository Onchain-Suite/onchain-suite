"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { campaignKeys } from "@/campaigns";
import { SMART_SENDING_TOAST } from "@/settings/constants/smart-sending";
import { useCanEditOrgSettings } from "@/settings/hooks/use-can-edit-org-settings";
import { useSeededDraft } from "@/settings/hooks/use-seeded-draft";
import {
  smartSendingKeys,
  smartSendingQueries,
} from "@/settings/smart-sending.queries";
import {
  smartSendingService,
  type SmartSendingSettings,
} from "@/settings/smart-sending.service";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";
import {
  formatHours,
  isSmartSendingDirty,
  parseSmartSendingWindow,
  showSmartSendingWindowError,
} from "@/settings/utils/smart-sending-window";

interface SmartSendingDraft {
  windowText: string;
  enabledByDefault: boolean;
}

const EMPTY_DRAFT: SmartSendingDraft = {
  windowText: "",
  enabledByDefault: false,
};

const seedDraft = (s: SmartSendingSettings): SmartSendingDraft => ({
  windowText: String(s.windowHours),
  enabledByDefault: s.enabledByDefault,
});

export interface UseSmartSendingResult {
  canEdit: boolean;
  settings: SmartSendingSettings | undefined;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
  windowText: string;
  setWindowText: (next: string) => void;
  enabledByDefault: boolean;
  setEnabledByDefault: (next: boolean) => void;
  /** Put the platform default back in the window box (not saved yet). */
  resetToDefault: () => void;
  windowIsValid: boolean;
  showWindowError: boolean;
  isDirty: boolean;
  isSaving: boolean;
  save: () => void;
}

/**
 * Smart Sending card logic: the saved settings, the editable draft (re-seeded
 * whenever the saved record changes) and the save mutation. Writes are
 * OWNER/ADMIN only (the backend enforces it); everyone can read.
 */
export function useSmartSending(): UseSmartSendingResult {
  const queryClient = useQueryClient();
  const canEdit = useCanEditOrgSettings();

  const settingsQuery = useQuery({
    ...smartSendingQueries.settings(),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const settings = settingsQuery.data;
  const { draft, setDraft } = useSeededDraft(settings, seedDraft, EMPTY_DRAFT);

  const { hours, isValid } = parseSmartSendingWindow(draft.windowText);
  const isDirty = isSmartSendingDirty({
    settings,
    hours,
    enabledByDefault: draft.enabledByDefault,
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      smartSendingService.updateSettings({
        windowHours: hours,
        enabledByDefault: draft.enabledByDefault,
      }),
    onSuccess: async (next) => {
      queryClient.setQueryData(smartSendingKeys.settings(), next);
      // The recipient estimate resolves the same window, so refresh it.
      await queryClient.invalidateQueries({ queryKey: campaignKeys.all });
      toast.success(
        `Smart Sending window set to ${formatHours(next.windowHours)}.`
      );
    },
    onError: (err) => {
      toast.error(errorOrFallback(err, SMART_SENDING_TOAST.saveFailed));
    },
  });

  return {
    canEdit,
    settings,
    isPending: settingsQuery.isPending,
    isError: settingsQuery.isError,
    retry: useStableCallback(() => {
      settingsQuery.refetch();
    }),
    windowText: draft.windowText,
    setWindowText: (windowText) => setDraft((d) => ({ ...d, windowText })),
    enabledByDefault: draft.enabledByDefault,
    setEnabledByDefault: (enabledByDefault) =>
      setDraft((d) => ({ ...d, enabledByDefault })),
    resetToDefault: () => {
      if (!settings) return;
      setDraft((d) => ({
        ...d,
        windowText: String(settings.defaultWindowHours),
      }));
    },
    windowIsValid: isValid,
    showWindowError:
      settings !== undefined && showSmartSendingWindowError(isValid),
    isDirty,
    isSaving: saveMutation.isPending,
    save: useStableCallback(() => saveMutation.mutate()),
  };
}
