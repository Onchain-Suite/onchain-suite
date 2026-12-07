"use client";

import { ChartLineData01Icon, LayerIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { hugeicon } from "@/components/common";
import { type PageTabItem, PageTabs } from "@/components/page/page-tabs";

import { AutomationStatsView } from "../components/automation-stats-view";
import { LoopsFirstRun } from "../components/loops-list/loops-first-run";
import { LoopsListBody } from "../components/loops-list/loops-list-body";
import { LoopsPageHeader } from "../components/loops-list/loops-page-header";
import { LoopsPagination } from "../components/loops-list/loops-pagination";
import { LoopsToolbar } from "../components/loops-list/loops-toolbar";
import type { LoopsView } from "../constants/loops-list";
import { useLoopsList } from "../hooks/use-loops-list";
import { ContractAddressNudge } from "@/settings/client";

const VIEW_TABS: PageTabItem[] = [
  { id: "automations", label: "Loops", icon: hugeicon(LayerIcon, "LoopsTab") },
  {
    id: "stats",
    label: "Stats",
    icon: hugeicon(ChartLineData01Icon, "StatsTab"),
  },
];

/**
 * Loops, in the 2.7 frame: the title, one sentence on what is live and what
 * it did, New Loop on the right, then search, the status filters and the
 * list. Stats is a second view of the same page. Filter, search and page live
 * in the URL.
 */
export function AutomationsListView() {
  const [view, setView] = useState<LoopsView>("automations");
  const enabled = view === "automations";
  // The Stats view fans out over the same endpoints; the list stands down.
  const { nothingYet } = useLoopsList(enabled);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <LoopsPageHeader enabled={enabled} hideDescription={nothingYet} />

      <PageTabs
        tabs={VIEW_TABS}
        value={view}
        onValueChange={(next) => setView(next as LoopsView)}
        layoutId="automations-view-tabs"
      />

      {!enabled ? (
        <AutomationStatsView />
      ) : nothingYet ? (
        <LoopsFirstRun />
      ) : (
        <>
          <ContractAddressNudge context="automation" />
          <LoopsToolbar />
          <LoopsListBody />
          <LoopsPagination />
        </>
      )}
    </div>
  );
}

export default AutomationsListView;
