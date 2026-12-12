import {
  PROPERTY_LABEL_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { ContractSuggestions } from "./contract-suggestions";
import { DiscoveredContracts } from "./discovered-contracts";
import { InterfaceHelp } from "./interface-help";
import { SourceHint } from "./source-hint";
import type { OnchainTriggerModel } from "@/automation/hooks/use-onchain-trigger-fields";
import {
  eventPlaceholder,
  eventSelectValue,
} from "@/automation/utils/onchain-trigger";

export interface EventFieldProps {
  nodeData: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  eventOptions: PropertySelectOption[];
  model: OnchainTriggerModel;
}

/**
 * The preset only IMPLIES an event, so the user has to see which one was
 * picked and choose another when it is wrong. A hidden implication that
 * silently matches nothing is the failure this panel exists to prevent.
 */
export function EventField({
  nodeData,
  onChange,
  eventOptions,
  model,
}: EventFieldProps) {
  const { contractAddress, isFetching } = model;
  const settled = contractAddress !== "" && !isFetching;
  return (
    <div className="space-y-2">
      <label className={PROPERTY_LABEL_CLASS}>Event</label>
      <PropertySelect
        placeholder={eventPlaceholder(contractAddress, isFetching)}
        disabled={!contractAddress}
        // Falls back to the event the preset RESOLVED to, so a confirmed
        // preset shows which event it picked rather than an empty box.
        value={eventSelectValue(nodeData, model.presetMatch)}
        // A chosen contract shows ONLY its real events (empty when none
        // resolve); the catalog list is for the no-contract case.
        options={contractAddress ? model.contractEventOptions : eventOptions}
        onChange={model.selectEvent}
      />
      {settled ? (
        <SourceHint
          source={model.source}
          hasOptions={model.contractEventOptions.length > 0}
        />
      ) : null}
      {model.suggestions.length > 0 ? (
        <ContractSuggestions
          suggestions={model.suggestions}
          onChange={onChange}
        />
      ) : null}
      {model.suggestions.length === 0 && model.discovered.length > 0 ? (
        <DiscoveredContracts
          discovered={model.discovered}
          onChange={onChange}
        />
      ) : null}
      {model.interfaceWouldHelp ? (
        <InterfaceHelp
          isSolana={model.isSolana}
          noEvents={model.contractEventOptions.length === 0}
          onOpen={() => model.setInterfaceDialogOpen(true)}
        />
      ) : null}
    </div>
  );
}
