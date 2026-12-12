import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";

import { FeeRateInput } from "./fee-rate-input";

interface FeeRateFormProps {
  inputId: string;
  draft: string;
  error: string | undefined;
  saving: boolean;
  onChange: (next: string) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}

/** The inline editor: percent input with Save and Cancel. */
export function FeeRateForm({
  inputId,
  draft,
  error,
  saving,
  onChange,
  onSubmit,
  onCancel,
}: FeeRateFormProps) {
  return (
    <form
      className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start"
      onSubmit={onSubmit}
    >
      <div className="sm:w-80">
        <FeeRateInput
          id={inputId}
          value={draft}
          onChange={onChange}
          error={error}
        />
      </div>
      <div className="flex gap-1">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={saving}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
