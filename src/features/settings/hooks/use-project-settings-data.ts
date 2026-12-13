import { useQuery } from "@tanstack/react-query";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { projectSettingsQueries } from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

export interface ProjectSettingsData {
  organizationId: string | null;
  /** Undefined while loading and when the read failed. */
  settings: ProjectSettingsFormData | undefined;
  isLoading: boolean;
  /** The read failed and there is nothing cached to show. */
  isError: boolean;
  retry: () => void;
}

/** The org's project settings (one cached read shared by every reader). */
export function useProjectSettingsData(): ProjectSettingsData {
  const { organizationId } = useAccountOrg();
  const settingsQuery = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: Boolean(organizationId),
  });
  return {
    organizationId,
    settings: settingsQuery.data,
    isLoading: settingsQuery.isLoading,
    isError: settingsQuery.isError && !settingsQuery.data,
    retry: () => {
      settingsQuery.refetch();
    },
  };
}
