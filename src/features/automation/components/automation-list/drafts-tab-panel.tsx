import { memo } from "react";

import { TabsContent } from "@/components/ui/tabs";

import { ListPager } from "./list-pager";
import { DraftsList } from "@/automation/components/drafts-list";
import type { Draft } from "@/automation/types";

interface DraftsTabPanelProps {
  drafts: Draft[];
  page: number;
  pageCount: number;
  onDelete: (draft: Draft) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const DraftsTabPanel = memo(function DraftsTabPanel({
  drafts,
  page,
  pageCount,
  onDelete,
  onPrev,
  onNext,
}: DraftsTabPanelProps) {
  return (
    <TabsContent value="drafts" className="space-y-4">
      <DraftsList drafts={drafts} onDelete={onDelete} />
      <ListPager
        page={page}
        pageCount={pageCount}
        onPrev={onPrev}
        onNext={onNext}
      />
    </TabsContent>
  );
});
