import type { AiSettings } from "@/settings/messaging-settings.service";

export const AI_SETTINGS_COPY = {
  loadFailed: "Couldn't load the AI settings.",
  saved: "AI settings saved.",
  saveFailed: "Couldn't save the AI settings.",
  readOnlyNote: "Only owners and admins can change the AI settings.",
} as const;

export interface AiWhoOption {
  value: AiSettings["who"];
  label: string;
}

/** Who may ask Intelligence a question, in the order the select lists them. */
export const AI_WHO_OPTIONS: readonly AiWhoOption[] = [
  { value: "everyone", label: "Everyone in the workspace" },
  { value: "admins", label: "Admins only" },
];
