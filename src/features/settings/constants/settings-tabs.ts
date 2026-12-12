import { parseAsStringLiteral } from "nuqs/server";

/** Every settings tab id, in nav order. The `tabs` list must match. */
export const SETTINGS_TAB_IDS = [
  "profile",
  "account",
  "privacy",
  "team",
  "sending",
  "exports",
  "fields",
  "audit",
  "billing",
  "rewards",
] as const;

export type SettingsTabId = (typeof SETTINGS_TAB_IDS)[number];

export const DEFAULT_SETTINGS_TAB: SettingsTabId = "profile";

/**
 * `?tab=<id>`. An unknown id parses to the default. The default is still
 * written to the URL (`clearOnDefault: false`) so a click on "Profile" keeps
 * the same `?tab=profile` shape the page always produced.
 */
export const settingsTabParser = parseAsStringLiteral(SETTINGS_TAB_IDS)
  .withDefault(DEFAULT_SETTINGS_TAB)
  .withOptions({ history: "replace", clearOnDefault: false });
