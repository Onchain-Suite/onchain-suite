"use client";

import { FeeRateChip } from "./fee-rate-chip";
import { FeeRateForm } from "./fee-rate-form";
import { FEE_RATE_HELP } from "@/settings/constants/contract-fee-rate";
import { useFeeRateEditor } from "@/settings/hooks/use-fee-rate-editor";

export { FeeRateInput, type FeeRateInputProps } from "./fee-rate-input";
export { FEE_RATE_HELP };

export interface ContractFeeRateProps {
  feeBps?: number;
  rowId: string;
  saving: boolean;
  onSave: (next: number | undefined) => Promise<unknown>;
}

/**
 * The fee rate on a saved contract row: a read-only chip until "Edit", then an
 * inline input. Saving sends integer bps, or `undefined` to clear it.
 */
export function ContractFeeRate({
  feeBps,
  rowId,
  saving,
  onSave,
}: ContractFeeRateProps) {
  const editor = useFeeRateEditor({ feeBps, onSave });

  if (!editor.editing) {
    return <FeeRateChip feeBps={feeBps} onEdit={editor.start} />;
  }
  return (
    <FeeRateForm
      inputId={`fee-${rowId}`}
      draft={editor.draft}
      error={editor.error}
      saving={saving || editor.pending}
      onChange={editor.change}
      onSubmit={editor.submit}
      onCancel={editor.cancel}
    />
  );
}
