import { Button } from "@/components/ui/button";

import { TEMPLATES_PER_PAGE } from "@/campaigns/constants/template-selector";

interface TemplatePaginationProps {
  page: number;
  pageCount: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}

export function TemplatePagination({
  page,
  pageCount,
  total,
  onPrevious,
  onNext,
}: TemplatePaginationProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-1 text-sm">
      <p className="text-muted-foreground">
        Showing {(page - 1) * TEMPLATES_PER_PAGE + 1}-
        {Math.min(page * TEMPLATES_PER_PAGE, total)} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-lg"
          disabled={page <= 1}
          onClick={onPrevious}
        >
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          Page {page} of {pageCount}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-lg"
          disabled={page >= pageCount}
          onClick={onNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
