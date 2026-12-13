import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";

import { useProjectSettingsWriter } from "./use-project-settings-writer";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";
import {
  type ContractFeeTarget,
  type ContractTarget,
  withFeeRate,
  withoutContract,
} from "@/settings/utils/contract-rows";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface ContractRowActions {
  /**
   * Remove the contract with this chain and address. `onSuccess` runs once it
   * is saved.
   */
  remove: (
    target: ContractTarget,
    options?: { onSuccess?: () => void }
  ) => void;
  /** Set or clear one contract's fee rate; rejects when the save fails. */
  saveFee: (target: ContractFeeTarget) => Promise<ProjectSettingsFormData>;
  removing: boolean;
  feeSaving: boolean;
}

/**
 * Remove a contract and set its fee rate. Each re-sends the whole list (the
 * API replaces it) and the saved document goes back to the cache. Fee rates
 * feed Estimated LTV.
 */
export function useContractRowActions(
  organizationId: string | null,
  settings: ProjectSettingsFormData | undefined
): ContractRowActions {
  const writer = useProjectSettingsWriter(organizationId, settings);
  const rows = () => settings?.contractAddresses ?? [];

  const removeMutation = useMutation({
    mutationFn: (target: ContractTarget) =>
      writer.save({ contractAddresses: withoutContract(rows(), target) }),
    onSuccess: (saved) => {
      writer.remember(saved);
      toast.success("Contract removed");
    },
    onError: (error: unknown) =>
      toast.error(errorOrFallback(error, "Failed to remove contract")),
  });

  const feeMutation = useMutation({
    mutationFn: (target: ContractFeeTarget) =>
      writer.save({ contractAddresses: withFeeRate(rows(), target) }),
    onSuccess: (saved) => {
      writer.remember(saved);
      toast.success(
        "Fee rate saved. It applies at each wallet's next enrichment."
      );
    },
    onError: (error: unknown) =>
      toast.error(errorOrFallback(error, "Failed to save fee rate")),
  });

  const remove = removeMutation.mutate;
  const saveFee = feeMutation.mutateAsync;
  const removing = removeMutation.isPending;
  const feeSaving = feeMutation.isPending;
  return useMemo(
    () => ({ remove, saveFee, removing, feeSaving }),
    [remove, saveFee, removing, feeSaving]
  );
}
