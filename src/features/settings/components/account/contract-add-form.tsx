import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FeeRateInput } from "./contract-fee-rate";
import { ROSTER_FORM_CLASS } from "@/settings/constants/account-roster";
import type { ContractAddForm as ContractAddFormState } from "@/settings/hooks/use-contract-add-form";
import type { SupportedChain } from "@/settings/types/project-settings";

interface ContractAddFormProps {
  form: ContractAddFormState;
  chains: SupportedChain[];
}

export function ContractAddForm({ form, chains }: ContractAddFormProps) {
  return (
    <form
      className={`${ROSTER_FORM_CLASS} sm:grid-cols-2`}
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
    >
      <Select
        value={form.draft.chain}
        onValueChange={(v) => form.setField("chain", v)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select a chain" />
        </SelectTrigger>
        <SelectContent>
          {chains.map((chain) => (
            <SelectItem key={chain.slug} value={chain.slug}>
              {chain.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        value={form.draft.label}
        onChange={(e) => form.setField("label", e.target.value)}
        placeholder="Label (optional)"
      />
      <Input
        className="sm:col-span-2"
        value={form.draft.address}
        onChange={(e) => form.setField("address", e.target.value)}
        placeholder="0x…"
      />
      <div className="sm:col-span-2">
        <FeeRateInput
          id="new-contract-fee"
          value={form.draft.feeRate}
          onChange={(next) => form.setField("feeRate", next)}
          error={form.feeError}
        />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={form.isPending}>
          {form.isPending ? "Adding…" : "Add contract"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={form.close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
