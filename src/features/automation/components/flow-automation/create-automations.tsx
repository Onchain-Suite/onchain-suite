"use client";

import { cn } from "@/lib/utils";

import { AutomationBuilderSkeleton } from "./automation-builder-skeleton";
import { ActivateAutomationDialog } from "./builder/activate-automation-dialog";
import { BuilderHeader } from "./builder/builder-header";
import { BuilderNotices } from "./builder/builder-notices";
import { BuilderWorkspace } from "./builder/builder-workspace";
import { AutomationStatsTab } from "./stats/automation-stats-tab";
import { useAutomationBuilder } from "@/automation/hooks/use-automation-builder";
import { PresendDialog } from "@/presend/client";

function CreateAutomationContent() {
  const builder = useAutomationBuilder();
  const { publish, issuesState, graph, activeTab } = builder;

  // While an existing automation's graph hydrates, show the layout-matching
  // skeleton instead of the empty chrome + spinner - same shape the route-level
  // loading.tsx renders, so there's no jump.
  if (builder.loading) return <AutomationBuilderSkeleton />;

  return (
    <div
      className={cn(
        "ab mx-auto w-full max-w-[1600px] px-4 py-3",
        activeTab === "builder" && "ab--build"
      )}
    >
      <PresendDialog {...builder.presend.presendGate.dialogProps} />
      <ActivateAutomationDialog
        open={publish.showActivateConfirm}
        onOpenChange={publish.setShowActivateConfirm}
        name={graph.automationData.name}
        stepCount={builder.stepCount}
        errorIssues={issuesState.errorIssues}
        confirming={
          publish.statusToggleMutation.isPending ||
          publish.publishMutation.isPending
        }
        confirmDisabled={
          !builder.canActivate || Boolean(builder.saveBlockedReason)
        }
        onConfirm={publish.activateAutomation}
      />

      <BuilderHeader builder={builder} />
      <BuilderNotices builder={builder} />

      {activeTab === "builder" ? (
        <BuilderWorkspace builder={builder} />
      ) : (
        <AutomationStatsTab
          stats={builder.automationStats}
          lastTriggered={graph.automationData.lastTriggered}
        />
      )}
    </div>
  );
}

export function CreateAutomation() {
  return <CreateAutomationContent />;
}
