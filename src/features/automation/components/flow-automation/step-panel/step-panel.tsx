"use client";

import { BranchStepPanel } from "./branch-step-panel";
import { DispatchSection } from "./dispatch-section";
import { EmailSection } from "./email-section";
import { InappSection } from "./inapp-section";
import { ListSection } from "./list-section";
import { PanelFoot, PanelHead, PanelTodo } from "./panel-ui";
import { PickField } from "./pick-field";
import { RunActionsSection } from "./run-actions-section";
import { SchemaSection } from "./schema-section";
import { SplitStepFields } from "./split-step-fields";
import { TagSection } from "./tag-section";
import { TelegramSection } from "./telegram-section";
import { TriggerFieldsSection } from "./trigger-fields-section";
import { WaitStepFields } from "./wait-step-fields";
import { WebhookSection } from "./webhook-section";
import { LibraryIcon } from "@/automation/components/flow-automation/node-icons";
import type { StepPanelModel } from "@/automation/types/builder";
import { asString } from "@/automation/utils/coerce";
import { issuesForNode } from "@/automation/utils/data-steps/step-issues";
import { waitOutlets } from "@/automation/utils/data-steps/wait-config";
import { canNudge } from "@/automation/utils/flow-edit";
import { stepKindLabel } from "@/automation/utils/step-summary";
import { nodeTriggerType } from "@/automation/utils/trigger-type";

export interface StepPanelProps {
  model: StepPanelModel;
}

/** The settings of the selected step: header, then the blocks its kind owns. */
export function StepPanel({ model }: StepPanelProps) {
  const { node, nodeId, step, editing, issues } = model;
  const { selection } = step;
  const { data } = selection;
  const update = step.updateSelectedNodeData;

  return (
    <div className="abp">
      <PanelHead
        entry={selection.isTrigger}
        icon={
          <LibraryIcon
            type={
              asString(data.actionType) ||
              asString(data.triggerType) ||
              asString(data.nodeType) ||
              (node.type ?? "")
            }
          />
        }
        eyebrow={selection.isTrigger ? "Trigger" : "Step"}
        title={stepKindLabel(
          selection.isTrigger
            ? nodeTriggerType(node)
            : asString(data.actionType) || asString(data.nodeType) || node.type
        )}
        onClose={model.onClose}
      />
      {model.setupHint ? <PanelTodo>{model.setupHint}</PanelTodo> : null}

      {selection.isTrigger && (
        <PickField
          label="What starts it"
          value={asString(data.triggerType) || asString(data.nodeType)}
          options={model.catalogs.triggerKindOptions}
          onChange={(type) => editing.changeTriggerType(nodeId, type)}
        />
      )}

      {selection.isTrigger && <TriggerFieldsSection model={model} />}

      {selection.isEmail && <EmailSection model={model} />}
      {selection.isInapp && <InappSection model={model} />}
      {selection.isTelegram && <TelegramSection model={model} />}
      {selection.isWebhook && <WebhookSection model={model} />}
      {selection.isDispatch && <DispatchSection model={model} />}
      {selection.isTag && <TagSection model={model} />}
      {selection.isList && <ListSection model={model} />}

      {selection.isWait && (
        <WaitStepFields
          data={data}
          issues={issuesForNode(issues, nodeId)}
          outlets={waitOutlets(model.edges, nodeId)}
          onChange={update}
          onMode={(mode) => editing.switchWaitMode(nodeId, mode)}
        />
      )}

      {selection.isBranch && (
        <BranchStepPanel
          nodeData={data}
          nodes={model.nodes}
          selectedNode={nodeId}
          issues={issuesForNode(issues, nodeId)}
          onChange={update}
        />
      )}

      {selection.schemaType === "split" && (
        <SplitStepFields
          data={data}
          hasGoal={model.hasGoal}
          onChange={update}
        />
      )}

      <SchemaSection model={model} />

      <RunActionsSection model={model} />

      <PanelFoot
        removeLabel={selection.isTrigger ? "Remove trigger" : "Remove step"}
        onRemove={() => editing.removeNode(nodeId)}
        onMove={
          selection.isTrigger ? undefined : (dir) => editing.nudge(nodeId, dir)
        }
        canMoveUp={canNudge(editing.flowTree, nodeId, -1)}
        canMoveDown={canNudge(editing.flowTree, nodeId, 1)}
      />
    </div>
  );
}
