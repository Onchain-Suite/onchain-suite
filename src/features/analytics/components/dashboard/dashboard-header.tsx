"use client";

import { Download04Icon, Globe02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { UsageChip } from "./usage-chip";
import { useAnalyticsExport } from "@/analytics/hooks/use-analytics-export";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { viewHeading } from "@/analytics/utils/view-heading";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");
const GlobeAltIcon = hugeicon(Globe02Icon, "GlobeAltIcon");

/** The page title and sentence, where dashboards are saved, Publish and Export. */
export function DashboardHeader() {
  const view = useAnalyticsView();
  const setPublishing = useDashboardDialogs((s) => s.setPublishing);
  const { exportCsv, exporting } = useAnalyticsExport(
    view.dashboard,
    view.period
  );
  const { heading, sub } = viewHeading(view);

  return (
    <header className="an-head">
      <div>
        <h1>{heading}</h1>
        {sub ? <p className="an-head__sub">{sub}</p> : null}
      </div>
      <span className="an-head__grow" />
      {view.isIndex || (view.dashboard && !view.dashboard.builtIn) ? (
        <UsageChip />
      ) : null}
      {view.dashboard ? (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPublishing(true)}
          >
            <GlobeAltIcon aria-hidden="true" />
            Publish
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={exporting}
          >
            <ArrowDownTrayIcon aria-hidden="true" />
            {exporting ? "Exporting…" : "Export"}
          </Button>
        </>
      ) : null}
    </header>
  );
}
