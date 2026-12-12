import { MAX_PER_CONTACT, parseLimitInput, WINDOW_DAYS } from "./frequency-cap";
import type { FrequencyCapSettings } from "@/settings/contracts";

/** What the message limit form holds while editing: the boxes are text. */
export interface FrequencyCapDraft {
  enabled: boolean;
  maxText: string;
  daysText: string;
}

/** The form before the saved limit loads: off, with the defaults typed in. */
export const EMPTY_FREQUENCY_CAP_DRAFT: FrequencyCapDraft = {
  enabled: false,
  maxText: String(MAX_PER_CONTACT.fallback),
  daysText: String(WINDOW_DAYS.fallback),
};

export const seedFrequencyCapDraft = (
  settings: FrequencyCapSettings
): FrequencyCapDraft => ({
  enabled: settings.enabled,
  maxText: String(settings.maxPerContact),
  daysText: String(settings.windowDays),
});

export interface FrequencyCapFormState {
  /** null when the box is empty, fractional or outside the backend's range. */
  maxPerContact: number | null;
  windowDays: number | null;
  isValid: boolean;
  isDirty: boolean;
}

/**
 * What the typed draft means against the saved limit. `settings` is null on a
 * backend that does not serve the setting, undefined before it loads; neither
 * is ever dirty.
 */
export function readFrequencyCapForm(
  draft: FrequencyCapDraft,
  settings: FrequencyCapSettings | null | undefined
): FrequencyCapFormState {
  const maxPerContact = parseLimitInput(draft.maxText, MAX_PER_CONTACT);
  const windowDays = parseLimitInput(draft.daysText, WINDOW_DAYS);
  const isDirty =
    !!settings &&
    (draft.enabled !== settings.enabled ||
      maxPerContact !== settings.maxPerContact ||
      windowDays !== settings.windowDays);
  return {
    maxPerContact,
    windowDays,
    isValid: maxPerContact !== null && windowDays !== null,
    isDirty,
  };
}

export interface FrequencyCapUpdate {
  enabled: boolean;
  maxPerContact?: number;
  windowDays?: number;
}

/** The PUT body: an invalid number is left out rather than sent. */
export const buildFrequencyCapUpdate = (
  enabled: boolean,
  form: Pick<FrequencyCapFormState, "maxPerContact" | "windowDays">
): FrequencyCapUpdate => ({
  enabled,
  ...(form.maxPerContact !== null ? { maxPerContact: form.maxPerContact } : {}),
  ...(form.windowDays !== null ? { windowDays: form.windowDays } : {}),
});
