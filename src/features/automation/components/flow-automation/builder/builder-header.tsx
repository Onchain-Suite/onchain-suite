"use client";

import { BuilderBar } from "../flow-canvas/builder-bar";
import type { AutomationBuilder } from "@/automation/hooks/use-automation-builder";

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

  return (
    <BuilderBar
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
      onName={(name) =>
        graph.setAutomationData({ ...graph.automationData, name })
      }
      onNameCommit={save.persistName}
      onTab={builder.setActiveTab}
      onToggleIssues={() => issuesState.setIssuesOpen((v) => !v)}
      onCheck={() => {
        issuesState.setIssuesOpen(true);
        publish.handleCheckFlow();
      }}
      onSave={save.handleSave}
      onPublish={publish.handlePublish}
      onPause={() => publish.statusToggleMutation.mutate("paused")}
      onTurnOn={() => publish.setShowActivateConfirm(true)}
      saveBlockedReason={builder.saveBlockedReason}
    />
  );
}
