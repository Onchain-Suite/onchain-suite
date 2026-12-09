"use client";

import { ChainLogo } from "@/components/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { IndexableChain } from "@/audience/contracts";
import type { EvmAddressCheck } from "@/audience/utils/evm-address";

const ADDRESS_HINT: Record<"format" | "checksum", string> = {
  format: "An EVM contract address is 0x followed by 40 hex characters.",
  checksum:
    "The capital letters do not match this address's checksum. Check it for a typo.",
};

export interface ContractTargetFieldsProps {
  chains: IndexableChain[];
  chainsLoading: boolean;
  chain: string;
  onChainChange: (slug: string) => void;
  address: string;
  onAddressChange: (value: string) => void;
  check: EvmAddressCheck;
}

/** Chain picker (mainnets, then testnets) and the contract address field. */
export function ContractTargetFields({
  chains,
  chainsLoading,
  chain,
  onChainChange,
  address,
  onAddressChange,
  check,
}: ContractTargetFieldsProps) {
  const mainnets = chains.filter((c) => !c.testnet);
  const testnets = chains.filter((c) => c.testnet);
  const hint =
    !check.ok && check.reason !== "empty" ? ADDRESS_HINT[check.reason] : null;

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="add-contract-chain"
          className="text-sm font-medium text-foreground"
        >
          Chain
        </label>
        <Select
          value={chain}
          onValueChange={onChainChange}
          disabled={chainsLoading}
        >
          <SelectTrigger id="add-contract-chain" className="w-full">
            <SelectValue
              placeholder={chainsLoading ? "Loading chains…" : "Select a chain"}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Mainnets</SelectLabel>
              {mainnets.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  <ChainLogo chain={c.slug} />
                  {c.label}
                </SelectItem>
              ))}
            </SelectGroup>
            {testnets.length > 0 ? (
              <SelectGroup>
                <SelectLabel>Testnets</SelectLabel>
                {testnets.map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>
                    <ChainLogo chain={c.slug} />
                    {c.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="add-contract-address"
          className="text-sm font-medium text-foreground"
        >
          Contract address
        </label>
        <Input
          id="add-contract-address"
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="0x…"
          spellCheck={false}
          autoComplete="off"
          className="font-mono text-sm"
          aria-invalid={hint ? true : undefined}
          aria-describedby={hint ? "add-contract-address-hint" : undefined}
        />
        {hint ? (
          <p
            id="add-contract-address-hint"
            className="text-xs text-destructive"
          >
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
