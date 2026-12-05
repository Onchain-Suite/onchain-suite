"use client";

import {
  Delete02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const EllipsisHorizontalIcon = hugeicon(
  MoreHorizontalIcon,
  "EllipsisHorizontalIcon"
);
const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

interface TagRowActionsProps {
  tag: string;
  onRename: (tag: string) => void;
  onDelete: (tag: string) => void;
}

/** The per-row "..." menu: rename or delete a tag. */
export const TagRowActions = memo(function TagRowActions({
  tag,
  onRename,
  onDelete,
}: TagRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Actions for ${tag}`}
          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
        >
          <EllipsisHorizontalIcon className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            onRename(tag);
          }}
        >
          <PencilSquareIcon className="size-4" aria-hidden="true" />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={(e) => {
            e.preventDefault();
            onDelete(tag);
          }}
        >
          <TrashIcon className="size-4" aria-hidden="true" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});
