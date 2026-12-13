"use client";

import { Switch } from "@/components/ui/switch";

import { SettingsFormSkeleton } from "./form-parts/settings-form-skeleton";
import { SettingsHeaderChip } from "./form-parts/settings-header-chip";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { SettingsSaveFooter } from "./form-parts/settings-save-footer";
import { SettingsToggleLabel } from "./form-parts/settings-toggle-label";
import { MessageLimitFields } from "./message-limit-fields";
import { SettingsCard } from "@/settings/components/settings-card";
import { MESSAGE_LIMIT_COPY } from "@/settings/constants/message-limit";
import { useMessageLimit } from "@/settings/hooks/use-message-limit";
import { describeFrequencyCap } from "@/settings/utils/frequency-cap";

/**
 * The workspace message limit: at most N marketing messages per contact
 * every D days, across every journey. A journey message that would go over
 * it is skipped and the contact moves on. Owner/admin only to change.
 * Hidden on a backend that does not serve the setting yet.
 */
export function MessageLimitCard() {
  const m = useMessageLimit();

  if (m.hidden) return null;

  const locked = !m.canEdit || m.isSaving;

  return (
    <SettingsCard
      title="Message limit per contact"
      description="Keep any one contact from getting too many marketing messages, across all your journeys."
      action={
        m.settings ? (
          <SettingsHeaderChip>
            {describeFrequencyCap(m.settings)}
          </SettingsHeaderChip>
        ) : undefined
      }
    >
      {m.isPending ? (
        <SettingsFormSkeleton />
      ) : m.isError || !m.settings ? (
        <SettingsLoadError
          message={MESSAGE_LIMIT_COPY.loadFailed}
          onRetry={m.retry}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <SettingsToggleLabel
              htmlFor="message-limit-enabled"
              label="Limit messages per contact"
              description="When a journey message would go over the limit, that message is skipped and the contact moves on to the next step."
            />
            <Switch
              id="message-limit-enabled"
              checked={m.draft.enabled}
              disabled={locked}
              onCheckedChange={(enabled) => m.patchDraft({ enabled })}
              className="data-[state=checked]:bg-primary"
            />
          </div>

          <MessageLimitFields
            draft={m.draft}
            onChange={m.patchDraft}
            maxValid={m.maxValid}
            daysValid={m.daysValid}
            disabled={locked}
          />

          <p className="text-xs leading-relaxed text-muted-foreground">
            Transactional emails, like receipts and one-time codes, never count
            and are never held back. Campaign emails count toward the limit, but
            are always sent.
          </p>

          <SettingsSaveFooter
            canEdit={m.canEdit}
            disabled={!m.isDirty || !m.isValid || m.isSaving}
            pending={m.isSaving}
            onSave={m.save}
            readOnlyNote={MESSAGE_LIMIT_COPY.readOnlyNote}
          />
        </div>
      )}
    </SettingsCard>
  );
}

export default MessageLimitCard;
