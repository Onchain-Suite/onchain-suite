"use client";

import {
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";
import { Frame, FramePanel } from "@/components/reui/frame";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { DashboardSummary } from "@/analytics/contracts";
import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { chartsLabel, madeOn } from "@/analytics/utils/gallery";

interface OwnCardProps {
  dashboard: DashboardSummary;
}

export function OwnCard({ dashboard }: OwnCardProps) {
  const openRename = useDashboardDialogs((s) => s.openRename);
  const openDelete = useDashboardDialogs((s) => s.openDelete);
  const { duplicate } = useDashboardCommands();
  const created = madeOn(dashboard.createdAt);
  return (
    <Frame
      role="article"
      aria-label={dashboard.name}
      className="relative min-h-[132px] transition-shadow hover:shadow-md"
    >
      <FramePanel className="flex flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/analytics/${dashboard.id}`}
            className="min-w-0 truncate text-sm font-semibold text-foreground after:absolute after:inset-0 hover:underline"
          >
            {dashboard.name}
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`More for ${dashboard.name}`}
                className="relative z-10 -mt-1 -mr-1 flex size-7 items-center justify-center rounded-md text-ink-tertiary hover:bg-tint-hover hover:text-foreground"
              >
                <Icon icon={MoreHorizontalIcon} className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openRename(dashboard)}>
                <Icon icon={Edit02Icon} className="mr-2 size-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => duplicate(dashboard)}>
                <Icon icon={Copy01Icon} className="mr-2 size-4" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => openDelete(dashboard)}
                className="text-destructive focus:text-destructive"
              >
                <Icon icon={Delete02Icon} className="mr-2 size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <span className="text-[13px] text-ink-secondary">
          {chartsLabel(dashboard.chartCount)}
        </span>
        {created ? (
          <span className="mt-auto text-xs text-ink-tertiary">
            Made {created}
          </span>
        ) : null}
      </FramePanel>
    </Frame>
  );
}
