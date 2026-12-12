import { useMemo } from "react";

import type { Pagination } from "@/hooks/client/use-pagination";
import { usePagination } from "@/hooks/client/use-pagination";

import { ROSTER_PER_PAGE } from "@/settings/constants/account-roster";
import type {
  ProjectSettingsAddressRow,
  ProjectSettingsFormData,
} from "@/settings/types/project-settings";
import { listedContracts } from "@/settings/utils/contract-rows";

export interface ContractsList {
  contracts: ProjectSettingsAddressRow[];
  pager: Pagination<ProjectSettingsAddressRow>;
}

/** The project's contracts, five to a page. */
export function useContractsList(
  settings: ProjectSettingsFormData | undefined
): ContractsList {
  const contracts = useMemo(
    () => listedContracts(settings?.contractAddresses),
    [settings?.contractAddresses]
  );
  const pager = usePagination(contracts, ROSTER_PER_PAGE);
  return { contracts, pager };
}
