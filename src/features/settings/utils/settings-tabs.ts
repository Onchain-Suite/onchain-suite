import {
  DEFAULT_SETTINGS_TAB,
  SETTINGS_TAB_IDS,
  type SettingsTabId,
} from "../constants/settings-tabs";

export interface SettingsTabGates {
  /** Billing is owner-only. */
  isOwner: boolean;
  /** Audit log is owner/admin only. */
  isAdmin: boolean;
  /** Sending approval applies to this workspace. */
  showSending: boolean;
  /** The backend supports contact fields (or the read failed, to retry). */
  showFields: boolean;
}

/** The tabs this viewer may see; ids without a gate are always visible. */
export function filterVisibleTabs<T extends { id: string }>(
  allTabs: readonly T[],
  gates: SettingsTabGates
): T[] {
  return allTabs.filter(
    (t) =>
      (t.id !== "billing" || gates.isOwner) &&
      (t.id !== "audit" || gates.isAdmin) &&
      (t.id !== "sending" || gates.showSending) &&
      (t.id !== "fields" || gates.showFields)
  );
}

export function isSettingsTabId(value: unknown): value is SettingsTabId {
  return (
    typeof value === "string" &&
    (SETTINGS_TAB_IDS as readonly string[]).includes(value)
  );
}

/**
 * The tab to show: the URL's tab while it is visible to this viewer, else
 * Profile (so a billing deep link without the role bounces, and opens once
 * the role resolves).
 */
export function resolveActiveTab(
  urlTab: SettingsTabId,
  visibleIds: ReadonlySet<string>
): SettingsTabId {
  return visibleIds.has(urlTab) ? urlTab : DEFAULT_SETTINGS_TAB;
}
