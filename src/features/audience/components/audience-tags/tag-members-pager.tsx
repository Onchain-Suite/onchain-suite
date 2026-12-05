"use client";

import { memo } from "react";

import { Button } from "@/components/ui/button";

import { formatCount } from "@/utils/number-format";

import { TAG_MEMBERS_PER_PAGE } from "@/audience/constants/audience-tags";

interface TagMembersPagerProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}

/** Previous/Next controls under a tag's member table. Hidden for one page. */
export const TagMembersPager = memo(function TagMembersPager({
  page,
  totalPages,
  total,
  onPageChange,
}: TagMembersPagerProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <span>
        Showing {(page - 1) * TAG_MEMBERS_PER_PAGE + 1}–
        {Math.min(page * TAG_MEMBERS_PER_PAGE, total)} of {formatCount(total)}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          className="rounded-lg"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-lg"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  );
});
