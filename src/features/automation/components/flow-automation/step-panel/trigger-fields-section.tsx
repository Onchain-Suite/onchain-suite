"use client";

import { DataTriggerFields, hasDataTriggerPanel } from "./data-trigger-fields";
import { TriggerResourceField } from "./trigger-resource-field";
import { DefiHealthFactorFields } from "@/automation/components/flow-automation/defi-health-factor-fields";
import { OnchainTriggerFields } from "@/automation/components/flow-automation/onchain-trigger-fields";
import type { StepPanelModel } from "@/automation/types/builder";
import { issuesForNode } from "@/automation/utils/data-steps/step-issues";

export interface TriggerFieldsSectionProps {
  model: StepPanelModel;
}

/** The config blocks of a trigger: DeFi, on-chain, data, or a resource picker. */
export function TriggerFieldsSection({ model }: TriggerFieldsSectionProps) {
  const { catalogs, step, nodeId, issues } = model;
  const { selection } = step;
  const { data, schemaType, triggerResource } = selection;
  const update = step.updateSelectedNodeData;

  return (
    <>
      {/* DeFi Health Factor: pool + threshold + chain. */}
      {selection.isDefiHealthTrigger && (
        <DefiHealthFactorFields
          nodeData={data}
          onChange={update}
          chainOptions={catalogs.chainOptions}
        />
      )}
      {selection.triggerIsOnchain && (
        <OnchainTriggerFields
          nodeData={data}
          onChange={update}
          schemaType={schemaType}
          hasImpliedEvent={selection.triggerHasImpliedEvent}
          contractCatalog={catalogs.contractCatalog}
          chainOptions={catalogs.chainOptions}
          svm={catalogs.svmByTriggerType.get(schemaType)}
          eventOptions={catalogs.eventOptions}
          eventDefinitionByValue={catalogs.eventDefinitionByValue}
        />
      )}
      {hasDataTriggerPanel(schemaType) && (
        <DataTriggerFields
          type={schemaType}
          data={data}
          issues={issuesForNode(issues, nodeId)}
          onChange={update}
        />
      )}
      {triggerResource && (
        <TriggerResourceField model={model} resource={triggerResource} />
      )}
    </>
  );
}
