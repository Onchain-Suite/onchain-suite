import { REVEAL_EMAILS_TOASTS } from "@/settings/constants/privacy";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

/**
 * The cached project settings after the reveal flag was saved: the saved
 * settings when nothing was cached, else the cache with only the flag changed
 * (the PUT response may carry less than the full form).
 */
export function withRevealContactEmails(
  cached: ProjectSettingsFormData | undefined,
  saved: ProjectSettingsFormData
): ProjectSettingsFormData {
  return cached
    ? { ...cached, revealContactEmails: saved.revealContactEmails }
    : saved;
}

export const revealToastMessage = (revealed: boolean | undefined): string =>
  revealed ? REVEAL_EMAILS_TOASTS.visible : REVEAL_EMAILS_TOASTS.hidden;
