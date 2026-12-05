import {
  GridViewIcon,
  LeftToRightListBulletIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { cn } from "@/lib/utils";

import { SORT_OPTIONS } from "@/campaigns/constants/template-selector";
import type { SortMode, ViewMode } from "@/campaigns/types/template-selector";

interface TemplateFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
}

export function TemplateFilters({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  sortMode,
  onSortModeChange,
}: TemplateFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative w-full flex-1">
        <Icon
          icon={Search01Icon}
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
        />
        <Input
          placeholder="Search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-10 rounded-xl border-border bg-background transition-all duration-300"
        />
      </div>
      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:flex-nowrap sm:justify-end sm:gap-3">
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onViewModeChange("grid")}
            aria-label="Grid view"
            className={cn(
              "h-8 w-8 rounded-lg transition-all duration-300",
              viewMode === "grid" && "bg-background shadow-sm"
            )}
          >
            <Icon icon={GridViewIcon} className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onViewModeChange("list")}
            aria-label="List view"
            className={cn(
              "h-8 w-8 rounded-lg transition-all duration-300",
              viewMode === "list" && "bg-background shadow-sm"
            )}
          >
            <Icon icon={LeftToRightListBulletIcon} className="h-4 w-4" />
          </Button>
        </div>
        <Select
          value={sortMode}
          onValueChange={(v) => onSortModeChange(v as SortMode)}
        >
          <SelectTrigger className="h-10 w-[190px] rounded-xl border-border bg-background sm:w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
