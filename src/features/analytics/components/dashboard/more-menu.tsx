"use client";

import {
  Delete02Icon,
  Download04Icon,
  Globe02Icon,
  GridViewIcon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useAnalyticsExport } from "@/analytics/hooks/use-analytics-export";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useNewDashboard } from "@/analytics/hooks/use-new-dashboard";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";

/** The dashboard's less-used actions, kept out of the way in one menu. */
export function MoreMenu() {
  const { dashboard, period, locked } = useAnalyticsView();
  const { exportCsv, exporting } = useAnalyticsExport(dashboard, period);
  const newDashboard = useNewDashboard();
  const setPublishing = useDashboardDialogs((s) => s.setPublishing);
  const openRename = useDashboardDialogs((s) => s.openRename);
  const openDelete = useDashboardDialogs((s) => s.openDelete);
  if (!dashboard) return null;
  const custom = !dashboard.builtIn;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon-sm" aria-label="More actions">
          <Icon icon={MoreHorizontalIcon} className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem onSelect={() => setPublishing(true)}>
          <Icon icon={Globe02Icon} className="mr-2 size-4" />
          Publish
        </DropdownMenuItem>
        <DropdownMenuItem disabled={exporting} onSelect={exportCsv}>
          <Icon icon={Download04Icon} className="mr-2 size-4" />
          {exporting ? "Exporting…" : "Export"}
        </DropdownMenuItem>
        {custom ? (
          <>
            <DropdownMenuSeparator />
            {locked ? null : (
              <DropdownMenuItem onSelect={() => openRename(dashboard)}>
                <Icon icon={PencilEdit02Icon} className="mr-2 size-4" />
                Rename
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onSelect={() => openDelete(dashboard)}
              className="text-destructive focus:text-destructive"
            >
              <Icon icon={Delete02Icon} className="mr-2 size-4" />
              Delete
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={newDashboard}>
          <Icon icon={PlusSignIcon} className="mr-2 size-4" />
          New dashboard
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/analytics/all">
            <Icon icon={GridViewIcon} className="mr-2 size-4" />
            All dashboards
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
