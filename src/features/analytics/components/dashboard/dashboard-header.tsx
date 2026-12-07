"use client";

import {
  ComputerIcon,
  Download04Icon,
  Globe02Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useAnalyticsExport } from "@/analytics/hooks/use-analytics-export";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useDashboardActions } from "@/analytics/hooks/use-dashboards";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { viewHeading } from "@/analytics/utils/view-heading";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");
const ComputerDesktopIcon = hugeicon(ComputerIcon, "ComputerDesktopIcon");
const GlobeAltIcon = hugeicon(Globe02Icon, "GlobeAltIcon");

/** The page title and sentence, where dashboards are saved, Publish and Export. */
export function DashboardHeader() {
  const view = useAnalyticsView();
  const { local } = useDashboardActions();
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
      {local ? (
        <span
          className="an-local"
          title="Custom dashboards and links are saved in this browser until the backend stores them."
        >
          <ComputerDesktopIcon aria-hidden="true" />
          Dashboards save in this browser
        </span>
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
