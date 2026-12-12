import type { AiSettings } from "@/settings/messaging-settings.service";

/** What the AI settings form edits. */
export interface AiSettingsDraft {
  enabled: boolean;
  who: AiSettings["who"];
}

/** The form before the saved settings load: on, for everyone. */
export const EMPTY_AI_SETTINGS_DRAFT: AiSettingsDraft = {
  enabled: true,
  who: "everyone",
};

export const seedAiSettingsDraft = (settings: AiSettings): AiSettingsDraft => ({
  enabled: settings.enabled,
  who: settings.who,
});

/** True when the draft differs from what is saved; never before it loads. */
export const isAiSettingsDirty = (
  draft: AiSettingsDraft,
  settings: AiSettings | undefined
): boolean =>
  settings !== undefined &&
  (draft.enabled !== settings.enabled || draft.who !== settings.who);
