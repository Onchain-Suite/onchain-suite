import type { MigrateSettings } from "../contracts";

/**
 * Settings as the wizard reads them. The wire shape is `MigrateSettingsState`;
 * here `saved` is null when the server did not say (one older than
 * 2026-12-12), so the UI can fall back to its own guess.
 */
export interface MigrateSettingsRead extends MigrateSettings {
  saved: boolean | null;
  updatedAt: string | null;
}

/** What a source's setup cannot do yet (2026-12-12), said in the UI. */
export interface MigrateSetupLimits {
  /** `none`: no preview rows at all; `needs-selection`: only once at least
   *  one collection is chosen. */
  preview: "full" | "none" | "needs-selection";
  /** The field map is not applied to this source's runs. */
  fieldMap: boolean;
}
