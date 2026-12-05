import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type { TabMode } from "@/campaigns/types/template-selector";

interface TemplateToolbarProps {
  tab: TabMode;
  onTabChange: (tab: TabMode) => void;
  onCreate: () => void;
}

/** Templates heading + Library/Saved tabs share one row, with the Create button. */
export function TemplateToolbar({
  tab,
  onTabChange,
  onCreate,
}: TemplateToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold text-foreground">Templates</h2>
        <Tabs value={tab} onValueChange={(v) => onTabChange(v as TabMode)}>
          <TabsList className="bg-muted rounded-xl p-1 w-fit">
            <TabsTrigger
              value="library"
              className="rounded-lg data-[state=active]:bg-background"
            >
              Email Library
            </TabsTrigger>
            <TabsTrigger
              value="saved"
              className="rounded-lg data-[state=active]:bg-background"
            >
              Email Saved
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <Button
        type="button"
        size="sm"
        onClick={onCreate}
        className="rounded-xl bg-primary text-primary-foreground shadow-sm transition-all duration-300 hover:bg-primary/90"
      >
        <Icon icon={PlusSignIcon} className="h-4 w-4" />
        Create
      </Button>
    </div>
  );
}
