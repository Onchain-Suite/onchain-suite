"use client";

import { memo } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { BuilderBar } from "../flow-canvas/builder-bar";
import type { AutomationBuilder } from "@/automation/hooks/use-automation-builder";

// Memoized with stable handlers below, so typing in a step (which changes the
// builder state but none of the bar's values) doesn't re-render the bar.
const MemoBuilderBar = memo(BuilderBar);

export interface BuilderHeaderProps {
  builder: AutomationBuilder;
}

type SaveState = "idle" | "saving" | "saved" | "error";

interface MutationFlags {
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
}

const saveStateOf = (m: MutationFlags): SaveState =>
  m.isPending ? "saving" : m.isError ? "error" : m.isSuccess ? "saved" : "idle";

/** The builder's bar: name, status, tabs and the save / publish actions. */
export function BuilderHeader({ builder }: BuilderHeaderProps) {
  const { graph, issuesState, save, publish, stepCount } = builder;
  const toggling =
    publish.statusToggleMutation.isPending || publish.publishMutation.isPending;

  const { setAutomationData } = graph;
  const { setIssuesOpen } = issuesState;
  const onName = useStableCallback((name: string) =>
    setAutomationData((prev) => ({ ...prev, name }))
  );
  const onNameCommit = useStableCallback(save.persistName);
  const onToggleIssues = useStableCallback(() => setIssuesOpen((v) => !v));
  const onCheck = useStableCallback(() => {
    setIssuesOpen(true);
    publish.handleCheckFlow();
  });
  const onSave = useStableCallback(save.handleSave);
  const onPublish = useStableCallback(publish.handlePublish);
  const onPause = useStableCallback(() =>
    publish.statusToggleMutation.mutate("paused")
  );
  const onTurnOn = useStableCallback(() =>
    publish.setShowActivateConfirm(true)
  );

  return (
    <MemoBuilderBar
      name={graph.automationData.name}
      status={graph.automationData.status}
      isNew={builder.isNew}
      tab={builder.activeTab}
      todo={issuesState.errorIssues.length}
      issuesOpen={issuesState.issuesOpen}
      hasSteps={stepCount > 0}
      saveState={saveStateOf(save.draftSaveMutation)}
      checking={save.validateMutation.isPending}
      saving={save.isSaving}
      publishing={publish.publishMutation.isPending}
      toggling={toggling}
      onName={onName}
      onNameCommit={onNameCommit}
      onTab={builder.setActiveTab}
      onToggleIssues={onToggleIssues}
      onCheck={onCheck}
      onSave={onSave}
      onPublish={onPublish}
      onPause={onPause}
      onTurnOn={onTurnOn}
      saveBlockedReason={builder.saveBlockedReason}
    />
  );
}
