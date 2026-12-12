"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import {
  automationListKeys,
  automationListQueries,
} from "../automation-list.queries";
import { automationSunsetService } from "../automation-sunset.service";
import { resolveSunset } from "../utils/sunset-setting";

export interface UseUnengagedSettingParams {
  /** Undefined until the automation exists on the server. */
  automationId?: string;
  settings: Record<string, unknown>;
  onSettingsChange: (next: Record<string, unknown>) => void;
}

/**
 * "Include unengaged contacts". Saved straight away through
 * `PUT /automations/:id/settings/sunset` and mirrored into the builder's
 * `settings.sunset`, because the builder saves the whole settings object. A
 * new (unsaved) automation has no id yet, so it only writes `settings.sunset`.
 */
export function useUnengagedSetting({
  automationId,
  settings,
  onSettingsChange,
}: UseUnengagedSettingParams) {
  const qc = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const key = automationListKeys.sunset(automationId);

  const query = useQuery({
    ...automationListQueries.sunset(automationId),
    enabled: Boolean(automationId),
  });

  const mutation = useMutation({
    mutationFn: (sunset: boolean) =>
      automationSunsetService.set(automationId ?? "", sunset),
    onSuccess: (res) => {
      qc.setQueryData(key, res);
      onSettingsChange({ ...settings, sunset: res.sunset });
    },
    onError: () => {
      toast.error("Couldn't save that setting. Try again.");
    },
  });

  const include = !resolveSunset(query.data?.sunset, settings.sunset);

  const apply = (nextInclude: boolean) => {
    const nextSunset = !nextInclude;
    if (automationId) mutation.mutate(nextSunset);
    else onSettingsChange({ ...settings, sunset: nextSunset });
  };

  /** Turning it on asks first; turning it off just does it. */
  const onToggle = (next: boolean) => {
    if (mutation.isPending) return;
    if (next) setConfirmOpen(true);
    else apply(false);
  };

  const onConfirm = () => {
    setConfirmOpen(false);
    apply(true);
  };

  return { include, confirmOpen, setConfirmOpen, onToggle, onConfirm };
}
