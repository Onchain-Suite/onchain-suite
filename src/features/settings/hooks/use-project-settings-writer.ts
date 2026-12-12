import { useQueryClient } from "@tanstack/react-query";

import {
  projectSettingsQueries,
  projectSettingsService,
} from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

export const SETTINGS_NOT_LOADED = "Project settings not loaded yet";

export interface ProjectSettingsWriter {
  /**
   * PUT the loaded settings with `patch` applied (the API replaces the whole
   * document, so every other field is carried over). Rejects when the settings
   * never loaded.
   */
  save: (
    patch: Partial<ProjectSettingsFormData>
  ) => Promise<ProjectSettingsFormData>;
  /** Write a saved document back to the cache. */
  remember: (saved: ProjectSettingsFormData) => void;
}

export function useProjectSettingsWriter(
  organizationId: string | null,
  settings: ProjectSettingsFormData | undefined
): ProjectSettingsWriter {
  const queryClient = useQueryClient();
  return {
    save: async (patch) => {
      if (!settings) throw new Error(SETTINGS_NOT_LOADED);
      return projectSettingsService.saveProjectSettings(
        { ...settings, ...patch },
        organizationId ?? undefined
      );
    },
    remember: (saved) =>
      queryClient.setQueryData(
        projectSettingsQueries.detail(organizationId).queryKey,
        saved
      ),
  };
}
