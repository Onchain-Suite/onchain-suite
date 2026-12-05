"use client";

import { AnalyticsPill } from "../flow-canvas/analytics-pill";
import { FlowCanvas } from "../flow-canvas/flow-canvas";
import { FlowSettingsPanel } from "../flow-settings-panel";
import { StepPanel } from "../step-panel/step-panel";
import type { AutomationBuilder } from "@/automation/hooks/use-automation-builder";

export interface BuilderWorkspaceProps {
  builder: AutomationBuilder;
}

/** The canvas and, beside it, the selected step's settings or the flow's own. */
export function BuilderWorkspace({ builder }: BuilderWorkspaceProps) {
  const { graph, catalogs, editing, canvas, issuesState, stepPanel } = builder;
  const { selectedNode } = graph;

  return (
    <div className="ab-grid">
      <FlowCanvas
        tree={editing.flowTree}
        nodes={canvas.canvasNodeMap}
        selected={selectedNode}
        severity={issuesState.issuesByNodeId}
        stepGroups={catalogs.stepGroups}
        triggerGroups={catalogs.triggerGroups}
        showStats={canvas.showAnalytics}
        overlay={
          builder.isNew ? undefined : (
            <AnalyticsPill
              on={canvas.showAnalytics}
              onToggle={() => canvas.setShowAnalytics((v) => !v)}
              overall={canvas.flowAnalyticsQuery.data?.overall}
              loading={canvas.flowAnalyticsQuery.isFetching}
            />
          )
        }
        onSelect={graph.setSelectedNode}
        onInsert={editing.insertAt}
        onMove={editing.moveTo}
        onAddTrigger={editing.addTrigger}
        onSetSplit={editing.setSplitEntries}
      />

      {/* The selected step's settings, or the flow's own when nothing is. */}
      <aside
        className="ab-panel scrollbar-sleek"
        aria-label={selectedNode ? "Step settings" : "Flow settings"}
      >
        {stepPanel ? (
          <StepPanel model={stepPanel} />
        ) : (
          <FlowSettingsPanel
            value={graph.flowSettings}
            onChange={graph.setFlowSettings}
            triggerEventType={builder.triggerEventType}
            automationId={builder.isNew ? undefined : builder.automationId}
            issues={issuesState.issues}
          />
        )}
      </aside>
    </div>
  );
}
