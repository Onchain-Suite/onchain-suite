"use client";

import { memo } from "react";

import { TagRow } from "@/audience/components/audience-tags/tag-row";
import type { TagRowData } from "@/audience/types/audience-tags";

interface TagsTableProps {
  rows: TagRowData[];
  onOpen: (tag: string) => void;
  onRename: (tag: string) => void;
  onDelete: (tag: string) => void;
}

/** The page of tags: name, rule, contact count and last update. */
export const TagsTable = memo(function TagsTable({
  rows,
  onOpen,
  onRename,
  onDelete,
}: TagsTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-5 py-3 font-medium">Tag</th>
            <th className="px-4 py-3 font-medium">Rule</th>
            <th className="px-4 py-3 text-right font-medium">Contacts</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="w-8 py-3" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <TagRow
              key={row.tag}
              row={row}
              onOpen={onOpen}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
});
