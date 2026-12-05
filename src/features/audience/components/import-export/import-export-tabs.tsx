import { memo } from "react";

import type { ActiveTab } from "@/audience/types/import-export";

interface ImportExportTabsProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

/** Import / Export switch shown in the page header on the first step. */
export const ImportExportTabs = memo(function ImportExportTabs({
  activeTab,
  onChange,
}: ImportExportTabsProps) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
      <button
        onClick={() => onChange("import")}
        className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
          activeTab === "import"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Import
      </button>
      <button
        onClick={() => onChange("export")}
        className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
          activeTab === "export"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Export
      </button>
    </div>
  );
});
