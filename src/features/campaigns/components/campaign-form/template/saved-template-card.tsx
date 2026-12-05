import { Tick02Icon } from "@hugeicons/core-free-icons";
import Image from "next/image";
import { memo } from "react";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import { TemplateOptionsMenu } from "./template-options-menu";
import { TemplateThumb } from "./template-thumb";
import type {
  TemplateRow,
  TemplateRowActions,
} from "@/campaigns/types/template-selector";

interface SavedTemplateCardProps extends TemplateRowActions {
  row: TemplateRow;
  selected: boolean;
  isSaved: boolean;
  cachedHtml?: string;
}

function SavedTemplateCardImpl({
  row,
  selected,
  isSaved,
  cachedHtml,
  onSelect,
  onHover,
  ...menuActions
}: SavedTemplateCardProps) {
  return (
    <div
      onClick={() => onSelect(row)}
      onMouseEnter={() => {
        if (!row.preview) onHover(row);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(row);
        }
      }}
      role="button"
      tabIndex={0}
      className={cn(
        "group cursor-pointer overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:shadow-lg",
        selected
          ? "border-primary shadow-lg ring-2 ring-primary/20"
          : "border-border hover:border-muted-foreground/30"
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        {row.preview ? (
          <Image
            src={row.preview || "/placeholder.svg"}
            alt={row.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = "none";
            }}
          />
        ) : cachedHtml ? (
          <TemplateThumb
            html={cachedHtml}
            title={`Template preview ${row.title}`}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            Preview
          </div>
        )}
        {selected ? (
          <div className="absolute top-3 right-3 bg-primary rounded-full p-1.5 shadow-lg">
            <Icon
              icon={Tick02Icon}
              className="h-4 w-4 text-primary-foreground"
            />
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2 border-t border-border px-3 py-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {row.title}
          </h3>
          <p className="text-xs text-muted-foreground">{row.date}</p>
        </div>
        <TemplateOptionsMenu row={row} isSaved={isSaved} {...menuActions} />
      </div>
    </div>
  );
}

export const SavedTemplateCard = memo(SavedTemplateCardImpl);
