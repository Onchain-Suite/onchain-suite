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

import { MetricBody } from "../metric-card";
import type { ChartKind, ChartSpec, MetricId } from "@/analytics/contracts";
import {
  CHART_LABEL,
  METRIC_GROUPS,
  metricDef,
  METRICS,
} from "@/analytics/data/metric-catalog";
import { useChartDraft } from "@/analytics/hooks/use-chart-draft";
import { useDashboardCommands } from "@/analytics/hooks/use-dashboard-commands";
import { useDashboardDialogs } from "@/analytics/stores/dashboard-dialogs.store";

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
 * Add or edit a chart, in one sentence: "Show [measure] as a [chart]". The
 * preview draws the real numbers, so what is saved is what the card shows.
 */
function ChartBuilderForm({ initial, editing }: ChartBuilderFormProps) {
  const { spec, setMetric, setTitle, setChart } = useChartDraft(
    initial,
    editing
  );
  const closeBuilder = useDashboardDialogs((s) => s.closeBuilder);
  const { saveChart, removeChart, savingChart } = useDashboardCommands();
  const def = metricDef(spec.metric);

  return (
    <Dialog open onOpenChange={(o) => !o && closeBuilder()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit chart" : "New chart"}</DialogTitle>
          <DialogDescription>
            Pick a measure and how to draw it. It uses the dashboard&apos;s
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
              aria-label="Measure"
              value={spec.metric}
              onChange={(e) => setMetric(e.target.value as MetricId)}
            >
              {METRIC_GROUPS.map((g) => (
                <optgroup key={g} label={g}>
                  {METRICS.filter((m) => m.group === g).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label.toLowerCase()}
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
              {def.charts.map((c) => (
                <option key={c} value={c}>
                  {CHART_LABEL[c]}
                </option>
              ))}
            </select>
          </p>
          <p className="an-cb__hint">
            {def.description}{" "}
            {def.periodic
              ? "Follows the period picker."
              : "Always the latest numbers."}
          </p>
          <div className="an-cb__preview">
            <MetricBody
              metric={spec.metric}
              chart={spec.chart}
              className="h-[220px]"
            />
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
              disabled={savingChart || !spec.title.trim()}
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
