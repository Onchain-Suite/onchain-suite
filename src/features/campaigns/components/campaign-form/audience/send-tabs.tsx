import { memo } from "react";

import { cn } from "@/lib/utils";

import { SEND_TABS, type SendTab } from "@/campaigns/constants/audience-step";

interface SendTabsProps {
  value: SendTab;
  onChange: (tab: SendTab) => void;
}

export const SendTabs = memo(function SendTabs({
  value,
  onChange,
}: SendTabsProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg bg-muted p-1 text-sm">
      {SEND_TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={cn(
            "rounded-md px-3 py-1 transition-colors",
            value === tab.key
              ? "bg-background font-medium text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
});
