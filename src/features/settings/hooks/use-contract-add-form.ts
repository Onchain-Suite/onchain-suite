import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useProjectSettingsWriter } from "./use-project-settings-writer";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";
import {
  type ContractDraft,
  EMPTY_CONTRACT_DRAFT,
  validateContractDraft,
} from "@/settings/utils/contract-rows";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

interface UseContractAddFormOptions {
  organizationId: string | null;
  settings: ProjectSettingsFormData | undefined;
  /** Called with the saved settings once the contract is stored. */
  onAdded: (saved: ProjectSettingsFormData) => void;
}

export interface ContractAddForm {
  adding: boolean;
  open: () => void;
  /** Close the form and drop what was typed. */
  close: () => void;
  draft: ContractDraft;
  /** Set one field. Typing in the fee rate clears its error. */
  setField: (field: keyof ContractDraft, value: string) => void;
  feeError: string | undefined;
  submit: () => void;
  isPending: boolean;
}

/** The "Add contract" form: open state, draft text, fee error and the save. */
export function useContractAddForm({
  organizationId,
  settings,
  onAdded,
}: UseContractAddFormOptions): ContractAddForm {
  const writer = useProjectSettingsWriter(organizationId, settings);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_CONTRACT_DRAFT);
  const [feeError, setFeeError] = useState<string | undefined>();

  const addMutation = useMutation({
    mutationFn: async () => {
      const result = validateContractDraft(draft);
      if (!result.ok) {
        if (result.field === "feeRate") setFeeError(result.error);
        throw new Error(result.error);
      }
      return writer.save({
        contractAddresses: [...(settings?.contractAddresses ?? []), result.row],
      });
    },
    onSuccess: (saved) => {
      writer.remember(saved);
      setAdding(false);
      setDraft(EMPTY_CONTRACT_DRAFT);
      setFeeError(undefined);
      toast.success("Contract added");
      onAdded(saved);
    },
    onError: (error: unknown) =>
      toast.error(errorOrFallback(error, "Failed to add contract")),
  });

  return {
    adding,
    open: () => setAdding(true),
    close: () => {
      setAdding(false);
      setDraft(EMPTY_CONTRACT_DRAFT);
      setFeeError(undefined);
    },
    draft,
    setField: (field, value) => {
      setDraft((d) => ({ ...d, [field]: value }));
      if (field === "feeRate") setFeeError(undefined);
    },
    feeError,
    submit: () => addMutation.mutate(),
    isPending: addMutation.isPending,
  };
}
