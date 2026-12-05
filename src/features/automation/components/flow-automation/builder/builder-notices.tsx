"use client";

import { BuilderIssuesPanel } from "../builder-issues-panel";
import type { AutomationBuilder } from "@/automation/hooks/use-automation-builder";
import { EmailSaveBlockedBanner } from "@/presend/client";
import { ContractAddressNudge } from "@/settings/client";

export interface BuilderNoticesProps {
  builder: AutomationBuilder;
}

/** What sits between the bar and the canvas: save block, contract nudge, issues. */
export function BuilderNotices({ builder }: BuilderNoticesProps) {
  const { issuesState, publish, graph, activeTab } = builder;
  const onBuilderTab = activeTab === "builder";

  return (
    <>
      <EmailSaveBlockedBanner block={builder.emailSaveBlock} className="mb-3" />

      {onBuilderTab && builder.hasOnchainTrigger ? (
        <ContractAddressNudge
          context="automation"
          hasContracts={builder.catalogs.hasSavedContracts}
        />
      ) : null}

      {/* What's wrong and where - the builder's answer to a backend graph
          rejection, which otherwise arrives as one opaque line. */}
      {onBuilderTab &&
      issuesState.issuesOpen &&
      issuesState.issues.length > 0 ? (
        <BuilderIssuesPanel
          issues={issuesState.issues}
          labelForNode={graph.labelForNode}
          onFocusNode={graph.focusNode}
          onRecheck={publish.handleCheckFlow}
          checking={builder.save.validateMutation.isPending}
          stale={issuesState.serverVerdictStale}
        />
      ) : null}
    </>
  );
}
