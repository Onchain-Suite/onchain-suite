"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";

import { useAutomationStats } from "@/automation/hooks/use-automation-stats";
import { useBuilderCatalogs } from "@/automation/hooks/use-builder-catalogs";
import { useBuilderGoLive } from "@/automation/hooks/use-builder-go-live";
import { useBuilderGraph } from "@/automation/hooks/use-builder-graph";
import { useBuilderHydration } from "@/automation/hooks/use-builder-hydration";
import { useBuilderIssues } from "@/automation/hooks/use-builder-issues";
import { useBuilderPickers } from "@/automation/hooks/use-builder-pickers";
import { useBuilderPresend } from "@/automation/hooks/use-builder-presend";
import { useBuilderPublish } from "@/automation/hooks/use-builder-publish";
import { useBuilderSave } from "@/automation/hooks/use-builder-save";
import { useBuilderTab } from "@/automation/hooks/use-builder-tab";
import { useBuilderWatches } from "@/automation/hooks/use-builder-watches";
import { useCanvasNodes } from "@/automation/hooks/use-canvas-nodes";
import { useEmailEditorSync } from "@/automation/hooks/use-email-editor-sync";
import { useFlowEditing } from "@/automation/hooks/use-flow-editing";
import { useSelectedStep } from "@/automation/hooks/use-selected-step";
import { useStepMutations } from "@/automation/hooks/use-step-mutations";
import type { StepPanelModel } from "@/automation/types/builder";
import { hasEmailNode } from "@/automation/utils/builder-nodes";
import { setupHintOf } from "@/automation/utils/setup-hint";

/**
 * Composes the automation builder: the graph, its catalogs and pickers, the
 * issues, saving and publishing, the selected step, and the canvas. The page
 * and its view components render what this returns and own no logic.
 */
export function useAutomationBuilder() {
  const params = useParams();
  const automationId = params?.id as string;
  const isNew = automationId === "new-id";

  const graph = useBuilderGraph(automationId);
  const {
    nodes,
    edges,
    selectedNode,
    setSelectedNode,
    automationData,
    flowSettings,
  } = graph;
  const [activeTab, setActiveTab] = useBuilderTab(isNew);

  const catalogs = useBuilderCatalogs(nodes);
  const pickers = useBuilderPickers();
  const watchesQuery = useBuilderWatches(
    automationId,
    isNew,
    automationData.status
  );

  const hasEmail = useMemo(() => hasEmailNode(nodes), [nodes]);
  // A send-email step needs a verified sending domain, or it can't deliver to
  // Gmail/Outlook. The runtime falls back to the platform sender, but that's
  // poor deliverability - so block go-live until the org has one.
  const emailNeedsSender =
    hasEmail &&
    !pickers.sendersLoading &&
    pickers.verifiedSenderIdentities.length === 0;

  const issuesState = useBuilderIssues({
    nodes,
    edges,
    graphKey: graph.graphKey,
    supportedNodeTypes: catalogs.supportedNodeTypes,
    emailNeedsSender,
    watches: watchesQuery.data,
    focusNode: graph.focusNode,
  });
  const { issues, errorIssues, reportGraphError } = issuesState;

  const presend = useBuilderPresend({
    nodes,
    labelForNode: graph.labelForNode,
    focusNode: graph.focusNode,
    setActiveTab,
  });

  const { automationDetailQuery, builderQuery, hydrateBuilderState } =
    useBuilderHydration({
      automationId,
      isNew,
      nodes,
      selectedNode,
      setNodes: graph.setNodes,
      setEdges: graph.setEdges,
      setSelectedNode,
      setFlowSettings: graph.setFlowSettings,
      setAutomationData: graph.setAutomationData,
      setWatchIssues: issuesState.setWatchIssues,
    });

  const save = useBuilderSave({
    automationId,
    isNew,
    nodes,
    edges,
    flowSettings,
    automationData,
    presend,
    hydrateBuilderState,
    recordServerIssues: issuesState.recordServerIssues,
    reportGraphError,
  });

  const publish = useBuilderPublish({
    automationId,
    isNew,
    automationData,
    setAutomationData: graph.setAutomationData,
    errorIssues,
    presend,
    detailQuery: automationDetailQuery,
    watchesQuery,
    setWatchIssues: issuesState.setWatchIssues,
    reportGraphError,
    runValidation: save.runValidation,
    saveMutation: save.saveMutation,
    setIsSaving: save.setIsSaving,
  });

  const step = useSelectedStep({
    nodes,
    setNodes: graph.setNodes,
    selectedNode,
  });
  const stepMutations = useStepMutations({
    automationId,
    isNew,
    selectedNode,
    node: step.node,
    selection: step.selection,
    updateSelectedNodeData: step.updateSelectedNodeData,
    reportGraphError,
  });
  const emailEditor = useEmailEditorSync({
    automationId,
    setNodes: graph.setNodes,
    emailTemplateOptions: pickers.emailTemplateOptions,
    selectedNode,
    selectedData: step.selection.data,
    updateSelectedNodeData: step.updateSelectedNodeData,
  });

  const editing = useFlowEditing({
    nodes,
    edges,
    setNodes: graph.setNodes,
    setEdges: graph.setEdges,
    setSelectedNode,
    flowSettings,
    setFlowSettings: graph.setFlowSettings,
    isNew,
    triggerCatalog: catalogs.triggerCatalog,
    actionCatalog: catalogs.actionCatalog,
  });

  const canvas = useCanvasNodes({
    automationId,
    isNew,
    nodes,
    edges,
    issuesByNodeId: issuesState.issuesByNodeId,
    watches: watchesQuery.data,
  });

  const automationStats = useAutomationStats({
    automationId,
    enabled: !isNew && activeTab === "stats",
    nodes,
    flowSettings,
  });

  const goLive = useBuilderGoLive({ nodes, errorIssues });

  const selectedSetupHint = setupHintOf(
    selectedNode ? canvas.canvasNodeMap.get(selectedNode)?.data : null
  );

  const stepPanel: StepPanelModel | null =
    selectedNode && step.node
      ? {
          nodeId: selectedNode,
          node: step.node,
          step,
          setupHint: selectedSetupHint,
          isNew,
          nodes,
          edges,
          issues,
          hasGoal: automationStats.hasGoal,
          catalogs,
          pickers,
          mutations: stepMutations,
          editing,
          openingEmailBuilder: emailEditor.openingEmailBuilder,
          openEmailBuilder: emailEditor.openEmailBuilder,
          onSaveDraft: save.handleSave,
          onClose: () => setSelectedNode(null),
        }
      : null;

  return {
    automationId,
    isNew,
    /** An existing automation's graph is still loading. */
    loading: !isNew && builderQuery.isLoading,
    activeTab,
    setActiveTab,
    graph,
    catalogs,
    issuesState,
    presend,
    save,
    publish,
    editing,
    canvas,
    automationStats,
    stepPanel,
    ...goLive,
  };
}

export type AutomationBuilder = ReturnType<typeof useAutomationBuilder>;
