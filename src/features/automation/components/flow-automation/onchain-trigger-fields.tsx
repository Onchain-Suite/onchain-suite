"use client";

import { AmountThresholdField } from "./amount-threshold-field";
import { ChainField } from "./onchain-trigger/chain-field";
import { ContractField } from "./onchain-trigger/contract-field";
import { EventField } from "./onchain-trigger/event-field";
import { SvmBlockedNotice } from "./onchain-trigger/svm-blocked-notice";
import { SvmProgramNotice } from "./onchain-trigger/svm-program-notice";
import type { PropertySelectOption } from "./property-select";
import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
} from "./property-select";
import type { OnchainCatalogDefinition } from "@/automation/automation.service";
import { ContractInterfaceDialog } from "@/automation/components/contract-interface-dialog";
import { useOnchainTriggerFields } from "@/automation/hooks/use-onchain-trigger-fields";
import type { ContractCatalogEntry } from "@/automation/types/onchain-trigger";
import type { SvmSupport } from "@/automation/utils/builder-catalog";

export interface OnchainTriggerFieldsProps {
  nodeData: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  schemaType: string;
  /**
   * True for business presets, which imply their event rather than asking for
   * one. The implication is exactly what has to be shown and confirmed.
   */
  hasImpliedEvent: boolean;
  contractCatalog: ContractCatalogEntry[];
  chainOptions: PropertySelectOption[];
  /**
   * Whether this trigger can run on Solana, from the backend catalog. Absent
   * against an older backend, which is treated as "unknown", not "no".
   */
  svm?: SvmSupport;
  eventOptions: PropertySelectOption[];
  eventDefinitionByValue: Map<string, OnchainCatalogDefinition>;
}

/**
 * The contract / event / chain fields of an ON-CHAIN trigger's property
 * panel. Large Transfer is the one preset whose whole meaning is a NUMBER the
 * user picks, so it also shows the amount field.
 */
export function OnchainTriggerFields(props: OnchainTriggerFieldsProps) {
  const { nodeData, onChange, schemaType, hasImpliedEvent } = props;
  const model = useOnchainTriggerFields(props);
  const { svmVerdict } = model;
  return (
    <>
      {schemaType === "large_transfer" ? (
        <AmountThresholdField
          amount={model.amountText}
          decimals={model.decimals}
          onChange={model.setThreshold}
          labelClass={PROPERTY_LABEL_CLASS}
          inputClass={PROPERTY_INPUT_CLASS}
          hintClass={PROPERTY_HINT_CLASS}
        />
      ) : null}
      {svmVerdict?.supported === false && (
        <SvmBlockedNotice verdict={svmVerdict} />
      )}
      {svmVerdict?.supported && <SvmProgramNotice verdict={svmVerdict} />}
      <ContractField
        nodeData={nodeData}
        onChange={onChange}
        contractCatalog={props.contractCatalog}
        hasImpliedEvent={hasImpliedEvent}
        hidden={svmVerdict !== null}
        model={model}
      />
      {(!hasImpliedEvent ||
        (model.contractAddress.length > 0 && !model.isFetching)) && (
        <EventField
          nodeData={nodeData}
          onChange={onChange}
          eventOptions={props.eventOptions}
          model={model}
        />
      )}
      <ChainField
        nodeData={nodeData}
        chainOptions={props.chainOptions}
        onChange={onChange}
      />
      <ContractInterfaceDialog
        open={model.interfaceDialogOpen}
        onOpenChange={model.setInterfaceDialogOpen}
        chain={model.resolvedChain}
        address={model.contractAddress}
        onSubmitted={model.onInterfaceSubmitted}
      />
    </>
  );
}
