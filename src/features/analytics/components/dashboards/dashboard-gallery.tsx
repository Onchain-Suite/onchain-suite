"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { DefaultCard } from "./gallery/default-card";
import { OwnCard } from "./gallery/own-card";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { useGalleryOverview } from "@/analytics/hooks/use-gallery-overview";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { DEFAULT_DASHBOARDS } from "@/analytics/utils/gallery";

/*
 * All dashboards, as a gallery (2.7, 7 Nov 2026). Analytics opens here, so it
 * is the front door to the numbers rather than a table. The defaults lead,
 * larger: what each answers, its headline for the last 30 days, a glimpse of
 * the trend, and a way straight into each tab. Dashboards people made follow
 * as cards, and a new one is a card in the same grid, where people look.
 */
export function DashboardGallery() {
  const { dashboards } = useAnalyticsView();
  const openNewDashboard = useDashboardDialogs((s) => s.openNewDashboard);
  const numbersFor = useGalleryOverview();
  const own = dashboards.filter((d) => !d.builtIn);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {DEFAULT_DASHBOARDS.map((d) => (
          <DefaultCard key={d.id} dashboard={d} {...numbersFor(d.id)} />
        ))}
      </div>

      <section aria-labelledby="own-dashboards" className="flex flex-col gap-3">
        <h2
          id="own-dashboards"
          className="text-sm font-semibold text-foreground"
        >
          Your dashboards
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {own.map((d) => (
            <OwnCard key={d.id} dashboard={d} />
          ))}
          <button
            type="button"
            onClick={openNewDashboard}
            className="flex min-h-[132px] flex-col items-start justify-center gap-1.5 rounded-xl border border-dashed border-border bg-transparent p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon icon={PlusSignIcon} className="size-4" />
            </span>
            <b className="text-sm font-semibold text-foreground">
              New dashboard
            </b>
            <span className="text-[13px] text-ink-tertiary">
              For a team, a launch or a weekly review, from the same measures.
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
