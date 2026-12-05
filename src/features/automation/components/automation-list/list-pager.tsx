import { memo } from "react";

interface ListPagerProps {
  page: number;
  pageCount: number;
  onPrev: () => void;
  onNext: () => void;
}

const BUTTON =
  "rounded-lg border border-border bg-card px-3 py-1.5 text-sm disabled:opacity-50";

export const ListPager = memo(function ListPager({
  page,
  pageCount,
  onPrev,
  onNext,
}: ListPagerProps) {
  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={onPrev}
        disabled={page <= 1}
        className={BUTTON}
      >
        Prev
      </button>
      <span className="text-xs text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={page >= pageCount}
        className={BUTTON}
      >
        Next
      </button>
    </div>
  );
});
