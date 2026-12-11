"use client";

import {
  Delete02Icon,
  GridViewIcon,
  PencilEdit02Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";

import { hugeicon } from "@/components/common";

import { BUILT_IN_PAGES } from "../constants/built-in-pages";
import { PERIOD_OPTIONS } from "../constants/period";
import type { AnalyticsPeriod } from "../contracts";
import { useAnalyticsView } from "../hooks/use-analytics-view";
import { useChartRoom } from "../hooks/use-chart-room";
import { useNewDashboard } from "../hooks/use-new-dashboard";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { useDashboardLayout } from "../stores/dashboard-layout.store";
import { LayoutActions } from "./dashboard/layout-actions";

const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const Squares2X2Icon = hugeicon(GridViewIcon, "Squares2X2Icon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

/** A custom dashboard's name and actions, the period, and the dashboard actions. */
export function TabBar() {
  const {
    dashboard: current,
    period,
    setPeriod,
    customCount,
    locked,
  } = useAnalyticsView();
  const dialogs = useDashboardDialogs(
    useShallow((s) => ({
      openNewChart: s.openNewChart,
      openRename: s.openRename,
      openDelete: s.openDelete,
    }))
  );
  const newDashboard = useNewDashboard();
  const room = useChartRoom();
  const editing = useDashboardLayout((s) => s.draft !== null);
  const canAddChart =
    current !== null &&
    !locked &&
    !editing &&
    (current.builtIn || current.charts.length > 0);
  const custom = current && !current.builtIn;
  return (
    <nav className="an-tabs" aria-label="Analytics views">
      {custom ? (
        <>
          <span className="an-tab__name">{current.name}</span>
          {locked ? null : (
            <button
              type="button"
              className="an-tab__own"
              onClick={() => dialogs.openRename(current)}
            >
              <PencilSquareIcon aria-hidden="true" />
              Rename
            </button>
          )}
          <button
            type="button"
            className="an-tab__own an-tab__own--del"
            onClick={() => dialogs.openDelete(current)}
          >
            <TrashIcon aria-hidden="true" />
            Delete
          </button>
        </>
      ) : null}
      <div className="an-tabs__right">
        {current ? (
          <select
            className="an-period"
            aria-label="Period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as AnalyticsPeriod)}
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        ) : null}
        <LayoutActions />
        {canAddChart ? (
          <button
            type="button"
            className="an-tabs__btn"
            onClick={dialogs.openNewChart}
            disabled={room.full}
            title={
              room.full
                ? `A dashboard holds up to ${room.limits.maxCharts} charts.`
                : undefined
            }
          >
            <PlusIcon aria-hidden="true" />
            Add a chart
          </button>
        ) : null}
        <button type="button" className="an-tabs__btn" onClick={newDashboard}>
          <PlusIcon aria-hidden="true" />
          New dashboard
        </button>
        <Link href="/analytics/all" className="an-tabs__btn">
          <Squares2X2Icon aria-hidden="true" />
          All dashboards <i>{BUILT_IN_PAGES.length + customCount}</i>
        </Link>
      </div>
    </nav>
  );
}
