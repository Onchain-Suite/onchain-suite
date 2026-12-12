"use client";

import { useQueryState } from "nuqs";

import {
  type SettingsTabId,
  settingsTabParser,
} from "../constants/settings-tabs";
import { isSettingsTabId, resolveActiveTab } from "../utils/settings-tabs";

export interface UseSettingsTabResult {
  activeTab: SettingsTabId;
  selectTab: (id: string) => void;
}

/**
 * The active settings tab, kept in the URL (`?tab=`). Derived, never copied
 * into state: a tab the viewer may not see resolves to Profile.
 */
export function useSettingsTab(
  visibleIds: ReadonlySet<string>
): UseSettingsTabResult {
  const [urlTab, setUrlTab] = useQueryState("tab", settingsTabParser);

  const selectTab = (id: string) => {
    if (isSettingsTabId(id)) setUrlTab(id).catch(() => undefined);
  };

  return { activeTab: resolveActiveTab(urlTab, visibleIds), selectTab };
}
