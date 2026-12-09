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

import { PERIOD_OPTIONS } from "../constants/period";
import type { AnalyticsPeriod } from "../contracts";
import { useAnalyticsView } from "../hooks/use-analytics-view";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { defaultFor } from "../utils/gallery";

const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");
const Squares2X2Icon = hugeicon(GridViewIcon, "Squares2X2Icon");
const TrashIcon = hugeicon(Delete02Icon, "TrashIcon");

/** The built-in tabs (or a custom dashboard's name), the period, and the dashboard actions. */
export function TabBar() {
  const {
    dashboard: current,
    period,
    setPeriod,
    customCount,
  } = useAnalyticsView();
  const dialogs = useDashboardDialogs(
    useShallow((s) => ({
      openNewChart: s.openNewChart,
      openNewDashboard: s.openNewDashboard,
      openRename: s.openRename,
      openDelete: s.openDelete,
    }))
  );
  const canAddChart =
    current !== null && (current.builtIn || current.charts.length > 0);
  const custom = current && !current.builtIn;
  return (
    <nav className="an-tabs" aria-label="Analytics views">
      {custom ? (
        <>
          <span className="an-tab__name">{current.name}</span>
          <button
            type="button"
            className="an-tab__own"
            onClick={() => dialogs.openRename(current)}
          >
            <PencilSquareIcon aria-hidden="true" />
            Rename
          </button>
          <button
            type="button"
            className="an-tab__own an-tab__own--del"
            onClick={() => dialogs.openDelete(current)}
          >
            <TrashIcon aria-hidden="true" />
            Delete
          </button>
        </>
      ) : (
        // A default dashboard shows its own tabs: Growth's three, or Retention.
        (current ? (defaultFor(current.id)?.tabs ?? []) : []).map((t) => (
          <Link
            key={t.id}
            href={`/analytics/${t.id}`}
            aria-current={current?.id === t.id ? "page" : undefined}
            className={`an-tab${current?.id === t.id ? " is-on" : ""}`}
          >
            {t.label}
          </Link>
        ))
      )}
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
        {canAddChart ? (
          <button
            type="button"
            className="an-tabs__btn"
            onClick={dialogs.openNewChart}
          >
            <PlusIcon aria-hidden="true" />
            Add a chart
          </button>
        ) : null}
        <button
          type="button"
          className="an-tabs__btn"
          onClick={dialogs.openNewDashboard}
        >
          <PlusIcon aria-hidden="true" />
          New dashboard
        </button>
        <Link href="/analytics/all" className="an-tabs__btn">
          <Squares2X2Icon aria-hidden="true" />
          All dashboards <i>{1 + customCount}</i>
        </Link>
      </div>
    </nav>
  );
}
