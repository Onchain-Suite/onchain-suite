import { cn } from "@/lib/utils";

import { SavedTemplateCard } from "./saved-template-card";
import { SavedTemplateRow } from "./saved-template-row";
import { TemplatePagination } from "./template-pagination";
import { TEMPLATE_GRID_CLASS } from "@/campaigns/constants/template-selector";
import type {
  TemplateRow,
  TemplateRowActions,
  ViewMode,
} from "@/campaigns/types/template-selector";

interface SavedTemplateListProps extends TemplateRowActions {
  rows: readonly TemplateRow[];
  total: number;
  page: number;
  pageCount: number;
  viewMode: ViewMode;
  isSaved: boolean;
  selectedId: string | undefined;
  htmlCache: Record<string, string>;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

export function SavedTemplateList({
  rows,
  total,
  page,
  pageCount,
  viewMode,
  isSaved,
  selectedId,
  htmlCache,
  onPreviousPage,
  onNextPage,
  ...actions
}: SavedTemplateListProps) {
  const isList = viewMode === "list";
  return (
    <>
      <div
        className={cn(
          "transition-all duration-300",
          isList ? "flex flex-col gap-1.5" : TEMPLATE_GRID_CLASS
        )}
      >
        {rows.map((row) =>
          isList ? (
            <SavedTemplateRow
              key={row.id}
              row={row}
              selected={selectedId === row.id}
              isSaved={isSaved}
              {...actions}
            />
          ) : (
            <SavedTemplateCard
              key={row.id}
              row={row}
              selected={selectedId === row.id}
              isSaved={isSaved}
              cachedHtml={htmlCache[row.id]}
              {...actions}
            />
          )
        )}
      </div>
      {pageCount > 1 ? (
        <TemplatePagination
          page={page}
          pageCount={pageCount}
          total={total}
          onPrevious={onPreviousPage}
          onNext={onNextPage}
        />
      ) : null}
    </>
  );
}
