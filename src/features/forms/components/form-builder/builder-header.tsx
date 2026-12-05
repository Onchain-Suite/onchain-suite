import {
  ArrowLeft01Icon,
  Edit02Icon,
  PauseIcon,
  PlayIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import { BUILDER_TABS } from "@/forms/constants/form-builder";
import type { BuilderTab } from "@/forms/types/form-builder";

interface BuilderHeaderProps {
  name: string;
  savedName: string;
  live: boolean;
  renaming: boolean;
  tab: BuilderTab;
  isSaving: boolean;
  isStatusPending: boolean;
  onName: (name: string) => void;
  onRenaming: (renaming: boolean) => void;
  onPersistName: () => void;
  onTab: (tab: BuilderTab) => void;
  onToggleLive: () => void;
  onSave: () => void;
}

export const BuilderHeader = memo(function BuilderHeader({
  name,
  savedName,
  live,
  renaming,
  tab,
  isSaving,
  isStatusPending,
  onName,
  onRenaming,
  onPersistName,
  onTab,
  onToggleLive,
  onSave,
}: BuilderHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/forms"
          className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <Icon icon={ArrowLeft01Icon} className="size-4" />
          Forms
        </Link>
        <span className="text-border">|</span>
        {renaming ? (
          <input
            autoFocus
            value={name}
            onChange={(e) => onName(e.target.value)}
            onBlur={() => {
              onPersistName();
              onRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onPersistName();
                onRenaming(false);
              } else if (e.key === "Escape") {
                onName(savedName);
                onRenaming(false);
              }
            }}
            aria-label="Form name"
            placeholder="Untitled form"
            className="min-w-0 max-w-[240px] rounded border border-border bg-background px-1.5 py-0.5 text-sm font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        ) : (
          <button
            type="button"
            onClick={() => onRenaming(true)}
            title="Rename form"
            className="group flex min-w-0 items-center gap-1.5 text-sm font-semibold text-foreground"
          >
            <span className="truncate">{name || "Untitled form"}</span>
            <Icon
              icon={Edit02Icon}
              className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            />
          </button>
        )}
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
            live
              ? "bg-success-bg text-success"
              : "bg-muted text-muted-foreground"
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              live ? "bg-success" : "bg-muted-foreground"
            )}
          />
          {live ? "Live" : "Draft"}
        </span>
      </div>

      <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
        {BUILDER_TABS.map((tt) => (
          <button
            key={tt}
            type="button"
            onClick={() => onTab(tt)}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium capitalize transition-colors",
              tab === tt
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tt}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleLive}
          disabled={isStatusPending}
        >
          {live ? (
            <>
              <Icon icon={PauseIcon} className="size-4" />
              Pause
            </>
          ) : (
            <>
              <Icon icon={PlayIcon} className="size-4" />
              Publish
            </>
          )}
        </Button>
        <Button size="sm" onClick={onSave} disabled={isSaving}>
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </div>
    </header>
  );
});
