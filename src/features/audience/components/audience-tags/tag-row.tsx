"use client";

import { memo } from "react";

import { TagRowActions } from "@/audience/components/audience-tags/tag-row-actions";
import type { TagRowData } from "@/audience/types/audience-tags";

interface TagRowProps {
  row: TagRowData;
  onOpen: (tag: string) => void;
  onRename: (tag: string) => void;
  onDelete: (tag: string) => void;
}

/** One tag row; clicking it opens the tag's member detail. */
export const TagRow = memo(function TagRow({
  row,
  onOpen,
  onRename,
  onDelete,
}: TagRowProps) {
  const { tag, countLabel, updatedLabel, updatedTitle } = row;
  return (
    <tr
      role="button"
      tabIndex={0}
      onClick={() => onOpen(tag)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(tag);
      }}
      className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
    >
      <td className="px-5 py-4 font-medium text-foreground">{tag}</td>
      <td className="px-4 py-4">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-muted-foreground" />
          Manual
        </span>
      </td>
      <td className="px-4 py-4 text-right tabular-nums text-foreground">
        {countLabel}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-muted-foreground">
        {updatedTitle ? (
          <span title={updatedTitle}>{updatedLabel}</span>
        ) : (
          updatedLabel
        )}
      </td>
      <td className="py-4 pr-3 text-right">
        <TagRowActions tag={tag} onRename={onRename} onDelete={onDelete} />
      </td>
    </tr>
  );
});
