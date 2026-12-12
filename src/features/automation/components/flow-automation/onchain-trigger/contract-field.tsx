import { useMemo } from "react";

import {
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
} from "../property-select";
import { ContractHint } from "./contract-hint";
import type { OnchainTriggerModel } from "@/automation/hooks/use-onchain-trigger-fields";
import type { ContractCatalogEntry } from "@/automation/types/onchain-trigger";
import { buildTriggerContractPatch } from "@/automation/utils/contracts";
import {
  buildPastedAddressPatch,
  contractHintKind,
  readContractValue,
} from "@/automation/utils/onchain-trigger";

export interface ContractFieldProps {
  nodeData: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  contractCatalog: ContractCatalogEntry[];
  hasImpliedEvent: boolean;
  /** Solana shows the protocol's program instead, so this asks for nothing. */
  hidden: boolean;
  model: OnchainTriggerModel;
}

/** Only on-chain triggers watch a contract: a saved one, or any pasted address. */
export function ContractField({
  nodeData,
  onChange,
  contractCatalog,
  hasImpliedEvent,
  hidden,
  model,
}: ContractFieldProps) {
  const value = readContractValue(nodeData);
  const options = useMemo(
    () =>
      contractCatalog.map((c) => ({
        value: c.address,
        label: c.name,
        hint: `(${c.chain})`,
      })),
    [contractCatalog]
  );
  const kind = contractHintKind({
    hasImpliedEvent,
    contractAddress: model.contractAddress,
    isFetching: model.isFetching,
    presetMatch: model.presetMatch,
  });
  return (
    <div className={hidden ? "hidden" : "space-y-2"}>
      <label className={PROPERTY_LABEL_CLASS}>Token or contract</label>
      <PropertySelect
        placeholder="Select contract"
        value={value}
        options={options}
        onChange={(next) =>
          onChange(buildTriggerContractPatch(next, contractCatalog))
        }
      />
      {/* Escape hatch: the select only lists saved contracts. Pasting any
          deployed address drives the same live event resolution. */}
      <input
        type="text"
        className={PROPERTY_INPUT_CLASS}
        placeholder="…or paste a contract address (0x…)"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(buildPastedAddressPatch(e.target.value))}
      />
      <ContractHint kind={kind} presetMatch={model.presetMatch} />
    </div>
  );
}
