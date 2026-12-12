"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

import { SettingsHeaderChip } from "./form-parts/settings-header-chip";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { SettingsSaveFooter } from "./form-parts/settings-save-footer";
import { SettingsToggleLabel } from "./form-parts/settings-toggle-label";
import { SmartSendingWindowField } from "./smart-sending-window-field";
import { SettingsCard } from "@/settings/components/settings-card";
import {
  SMART_SENDING_READ_ONLY_NOTE,
  SMART_SENDING_TOAST,
} from "@/settings/constants/smart-sending";
import { useSmartSending } from "@/settings/hooks/use-smart-sending";
import {
  describeSmartSendingWindow,
  formatHours,
} from "@/settings/utils/smart-sending-window";

/**
 * Org-wide Smart Sending settings - the "account settings" destination the
 * campaign builder's Smart Sending copy points at.
 *
 * The window set here applies to every campaign that doesn't override it, at
 * send time and in the recipient estimate alike.
 */
export function SmartSendingCard() {
  const s = useSmartSending();
  const locked = !s.canEdit || s.isSaving;

  return (
    <SettingsCard
      title="Smart Sending"
      description="Skip contacts who were messaged recently, so the same people aren't over-contacted."
      action={
        s.settings ? (
          <SettingsHeaderChip>
            {describeSmartSendingWindow(s.settings)}
          </SettingsHeaderChip>
        ) : undefined
      }
    >
      {s.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full max-w-xs rounded-lg" />
          <Skeleton className="h-6 w-64 rounded-lg" />
        </div>
      ) : s.isError ? (
        <SettingsLoadError
          message={SMART_SENDING_TOAST.loadFailed}
          onRetry={s.retry}
        />
      ) : (
        <div className="space-y-5">
          <SmartSendingWindowField
            value={s.windowText}
            onChange={s.setWindowText}
            disabled={locked}
            invalid={s.showWindowError}
          >
            {s.settings?.isCustomWindow && s.canEdit ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-lg"
                disabled={s.isSaving}
                onClick={s.resetToDefault}
              >
                Reset to {formatHours(s.settings.defaultWindowHours)} default
              </Button>
            ) : null}
          </SmartSendingWindowField>

          <section className="flex items-start justify-between gap-4 border-t border-border/50 pt-5">
            <SettingsToggleLabel
              htmlFor="smart-sending-default"
              label="On by default for new campaigns"
              description="Applies to campaigns that never saved a tracking config. A campaign's own Smart Sending toggle always wins."
            />
            <Switch
              id="smart-sending-default"
              checked={s.enabledByDefault}
              disabled={locked}
              onCheckedChange={s.setEnabledByDefault}
              className="data-[state=checked]:bg-primary"
            />
          </section>

          <SettingsSaveFooter
            canEdit={s.canEdit}
            disabled={!s.isDirty || !s.windowIsValid || s.isSaving}
            pending={s.isSaving}
            onSave={s.save}
            readOnlyNote={SMART_SENDING_READ_ONLY_NOTE}
          />
        </div>
      )}
    </SettingsCard>
  );
}

export default SmartSendingCard;
