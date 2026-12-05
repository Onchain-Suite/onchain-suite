import {
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  MoreVerticalIcon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import type { MouseEvent } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";

import type {
  TemplateRow,
  TemplateRowActions,
} from "@/campaigns/types/template-selector";

interface TemplateOptionsMenuProps extends Pick<
  TemplateRowActions,
  "onPreview" | "onUse" | "onEdit" | "onDuplicate" | "onRename" | "onDelete"
> {
  row: TemplateRow;
  /** Edit, duplicate, rename and delete only apply to saved templates. */
  isSaved: boolean;
  compact?: boolean;
}

export function TemplateOptionsMenu({
  row,
  isSaved,
  compact = false,
  onPreview,
  onUse,
  onEdit,
  onDuplicate,
  onRename,
  onDelete,
}: TemplateOptionsMenuProps) {
  // The card itself is clickable, so menu clicks must not select the row.
  const run =
    (action: (row: TemplateRow) => void) => (e: MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      action(row);
    };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("shrink-0 rounded-lg", compact ? "h-7 w-7" : "h-8 w-8")}
          aria-label="Template options"
          onClick={(e) => e.stopPropagation()}
        >
          <Icon icon={MoreVerticalIcon} className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={run(onPreview)}>
          <Icon icon={Search01Icon} className="h-4 w-4" />
          Preview
        </DropdownMenuItem>
        <DropdownMenuItem onClick={run(onUse)}>
          <Icon icon={Tick02Icon} className="h-4 w-4" />
          Use template
        </DropdownMenuItem>
        {isSaved ? (
          <>
            <DropdownMenuItem onClick={run(onEdit)}>
              <Icon icon={Edit02Icon} className="h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={run(onDuplicate)}>
              <Icon icon={Copy01Icon} className="h-4 w-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem onClick={run(onRename)}>
              <Icon icon={Edit02Icon} className="h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={run(onDelete)}>
              <Icon icon={Delete02Icon} className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
