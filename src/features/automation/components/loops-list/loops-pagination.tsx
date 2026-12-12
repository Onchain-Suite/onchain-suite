"use client";

import { Button } from "@/components/ui/button";

import { useLoopsList } from "@/automation/hooks/use-loops-list";
import { useLoopsParams } from "@/automation/hooks/use-loops-params";

/** Previous / Next and the range being shown; hidden when one page is all. */
export function LoopsPagination() {
  const { total, page, paging } = useLoopsList(true);
  const { setPage } = useLoopsParams();
  const { hasPrev, hasNext, showingFrom, showingTo } = paging;
  if (!hasPrev && !hasNext) return null;
  return (
    <div className="flex items-center justify-between text-sm text-ink-secondary">
      <span>
        {total !== undefined ? (
          <>
            Showing {showingFrom.toLocaleString()}-{showingTo.toLocaleString()}{" "}
            of {total.toLocaleString()}
          </>
        ) : (
          <>Page {page}</>
        )}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={!hasPrev}
          onClick={() => setPage(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!hasNext}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
