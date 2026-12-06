import { memo } from "react";

import { TableSkeleton } from "@/components/page/page-skeleton";
import { TabsContent } from "@/components/ui/tabs";

import { ListPager } from "./list-pager";
import { ActiveAutomationsList } from "@/automation/components/active";
import type { Automation } from "@/automation/types";

interface ActiveTabPanelProps {
  loading: boolean;
  automations: Automation[];
  searchQuery: string;
  page: number;
  pageCount: number;
  onToggleStatus: (automation: Automation) => void;
  onDuplicate: (automation: Automation) => void;
  onDelete: (automation: Automation) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const ActiveTabPanel = memo(function ActiveTabPanel({
  loading,
  automations,
  searchQuery,
  page,
  pageCount,
  onToggleStatus,
  onDuplicate,
  onDelete,
  onPrev,
  onNext,
}: ActiveTabPanelProps) {
  return (
    <TabsContent value="active" className="space-y-4">
      {loading ? (
        <TableSkeleton />
      ) : (
        <ActiveAutomationsList
          automations={automations}
          searchQuery={searchQuery}
          onToggleStatus={onToggleStatus}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
        />
      )}
      <ListPager
        page={page}
        pageCount={pageCount}
        onPrev={onPrev}
        onNext={onNext}
      />
    </TabsContent>
  );
});
