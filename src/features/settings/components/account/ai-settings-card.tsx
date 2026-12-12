"use client";

import { Switch } from "@/components/ui/switch";

import { AiWhoSelect } from "./ai-who-select";
import { SettingsFormSkeleton } from "./form-parts/settings-form-skeleton";
import { SettingsHeaderChip } from "./form-parts/settings-header-chip";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { SettingsSaveFooter } from "./form-parts/settings-save-footer";
import { SettingsToggleLabel } from "./form-parts/settings-toggle-label";
import { SettingsCard } from "@/settings/components/settings-card";
import { AI_SETTINGS_COPY } from "@/settings/constants/ai-settings";
import { useAiSettings } from "@/settings/hooks/use-ai-settings";

/**
 * Intelligence/AI settings. Whether Intelligence answers questions with an AI
 * model, and who may ask. A question becomes a query written by an AI model
 * that sees the question and the names of your tables and lists, never the rows;
 * the query runs inside the workspace and is checked before it runs. Turned off,
 * segments still work by hand. Owner/admin only to change.
 */
export function AiSettingsCard() {
  const ai = useAiSettings();
  const locked = !ai.canEdit || ai.isSaving;

  return (
    <SettingsCard
      title="Intelligence AI"
      description="Intelligence can turn a question into a query with an AI model. The model sees your question and the names of your tables and lists, never the rows."
      action={
        ai.settings ? (
          <SettingsHeaderChip>
            {ai.settings.enabled ? "On" : "Off"}
          </SettingsHeaderChip>
        ) : undefined
      }
    >
      {ai.isPending ? (
        <SettingsFormSkeleton />
      ) : ai.isError || !ai.settings ? (
        <SettingsLoadError
          message={AI_SETTINGS_COPY.loadFailed}
          onRetry={ai.retry}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <SettingsToggleLabel
              htmlFor="ai-enabled"
              label="Let Intelligence answer questions with AI"
              description="Turned off, Intelligence still runs segments and saved queries by hand, and AI fields stop filling."
            />
            <Switch
              id="ai-enabled"
              checked={ai.draft.enabled}
              disabled={locked}
              onCheckedChange={ai.setEnabled}
              className="data-[state=checked]:bg-primary"
            />
          </div>

          {ai.draft.enabled ? (
            <AiWhoSelect
              value={ai.draft.who}
              onChange={ai.setWho}
              disabled={locked}
            />
          ) : null}

          <SettingsSaveFooter
            canEdit={ai.canEdit}
            disabled={!ai.isDirty || ai.isSaving}
            pending={ai.isSaving}
            onSave={ai.save}
            readOnlyNote={AI_SETTINGS_COPY.readOnlyNote}
          />
        </div>
      )}
    </SettingsCard>
  );
}

export default AiSettingsCard;
