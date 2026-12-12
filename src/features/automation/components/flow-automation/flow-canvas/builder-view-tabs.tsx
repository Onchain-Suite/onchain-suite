"use client";

import type { BuilderTab } from "@/automation/types/builder-bar";

interface BuilderViewTabsProps {
  tab: BuilderTab;
  onTab: (tab: BuilderTab) => void;
}

/** Builder / Stats view switch. */
export function BuilderViewTabs({ tab, onTab }: BuilderViewTabsProps) {
  return (
    <div className="ab-tabs" role="tablist" aria-label="View">
      <button
        type="button"
        role="tab"
        aria-selected={tab === "builder"}
        onClick={() => onTab("builder")}
      >
        Builder
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "stats"}
        onClick={() => onTab("stats")}
      >
        Stats
      </button>
    </div>
  );
}
