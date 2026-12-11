"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { ResolvedChart } from "../resolved-chart";
import { SetupHint } from "./setup-hint";
import type { ChartKind, ChartSpec, MetricId } from "@/analytics/contracts";
import { CHART_LABEL } from "@/analytics/data/metric-catalog";
import { useAnalyticsView } from "@/analytics/hooks/use-analytics-view";
import { catalogItem, useCatalog } from "@/analytics/hooks/use-catalog";
import { useChartPreview } from "@/analytics/hooks/use-chart-data";
import { useChartDraft } from "@/analytics/hooks/use-chart-draft";
import { useChartRoom } from "@/analytics/hooks/use-chart-room";
import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";
import { kindBlockedReason } from "@/analytics/utils/page-room";

/** The chart builder, open while the dialogs store holds a chart to draft. */
export function ChartBuilderDialog() {
  const builder = useDashboardDialogs((s) => s.builder);
  // A fresh form per chart: the draft starts from what was opened.
  return builder ? (
    <ChartBuilderForm
      key={builder.spec.id}
      initial={builder.spec}
      editing={builder.editing}
    />
  ) : null;
}

interface ChartBuilderFormProps {
  initial: ChartSpec;
  editing: boolean;
}

/**
 * Add or edit a chart, in one sentence: "Show [data] as a [chart]". The data
 * points come from the catalog, each with the charts that suit it. The preview
 * draws the real numbers, so what is saved is what the card shows.
 */
function ChartBuilderForm({ initial, editing }: ChartBuilderFormProps) {
  const { data: catalog } = useCatalog();
  const { spec, setMetric, setTitle, setChart } = useChartDraft(
    initial,
    editing,
    catalog
  );
  const { period } = useAnalyticsView();
  const room = useChartRoom(editing ? spec.id : undefined);
  const closeBuilder = useDashboardDialogs((s) => s.closeBuilder);
  const { saveChart, removeChart, savingChart } = useDashboardCommands();
  const preview = useChartPreview(spec.metric, period);
  const item = catalogItem(catalog, spec.metric);
  const groups = Array.from(
    new Set((catalog?.items ?? []).map((i) => i.group))
  );
  const blocked = !editing && room.full;

  return (
    <Dialog open onOpenChange={(o) => !o && closeBuilder()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit chart" : "New chart"}</DialogTitle>
          <DialogDescription>
            Pick the data and how to draw it. It uses the dashboard&apos;s
            period.
          </DialogDescription>
        </DialogHeader>
        <div className="an-cb">
          <input
            className="an-cb__title"
            aria-label="Chart title"
            value={spec.title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <p className="an-cb__sentence">
            Show
            <select
              className="an-cb__pick"
              aria-label="Data"
              value={spec.metric}
              onChange={(e) => setMetric(e.target.value as MetricId)}
            >
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {(catalog?.items ?? [])
                    .filter((i) => i.group === g)
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label.toLowerCase()}
                        {i.missing.length > 0 ? " (needs setup)" : ""}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            as a
            <select
              className="an-cb__pick"
              aria-label="Chart"
              value={spec.chart}
              onChange={(e) => setChart(e.target.value as ChartKind)}
            >
              {(item?.charts ?? [spec.chart]).map((c) => (
                <option
                  key={c}
                  value={c}
                  disabled={
                    c !== spec.chart &&
                    kindBlockedReason(c, room, room.limits) !== null
                  }
                >
                  {CHART_LABEL[c]}
                </option>
              ))}
            </select>
          </p>
          <p className="an-cb__hint">
            {item?.description}{" "}
            {item?.periodic
              ? "Follows the period picker."
              : "Always the latest numbers."}
          </p>
          <SetupHint missing={item?.missing ?? []} />
          {room.tablesFull && spec.chart !== "table" ? (
            <p className="an-cb__hint">
              A dashboard holds up to {room.limits.maxTables} tables.
            </p>
          ) : null}
          {blocked ? (
            <p className="an-cb__hint" role="alert">
              This dashboard has {room.limits.maxCharts} charts, the most a page
              holds. Remove one to add another.
            </p>
          ) : null}
          <div className="an-cb__preview">
            {preview.data ? (
              <ResolvedChart
                data={preview.data}
                chart={spec.chart}
                className="h-[220px]"
              />
            ) : (
              <p className="an-cb__hint">
                {preview.error
                  ? "Couldn't load a preview."
                  : "Loading preview…"}
              </p>
            )}
          </div>
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {editing ? (
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => removeChart(spec.id)}
            >
              Remove chart
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={closeBuilder}>
              Cancel
            </Button>
            <Button
              disabled={savingChart || blocked || !spec.title.trim()}
              onClick={() => saveChart({ ...spec, title: spec.title.trim() })}
            >
              {savingChart ? "Saving…" : "Save to dashboard"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
