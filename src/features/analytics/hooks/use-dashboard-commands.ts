"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type {
  BuiltInDashboardId,
  ChartSpec,
  DashboardSummary,
} from "../contracts";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
import { useDashboardLayout } from "../stores/dashboard-layout.store";
import { isDashboardLimitError } from "../utils/api-errors";
import { builtInCharts } from "../utils/built-in-charts";
import { errorMessage } from "../utils/error-message";
import { useAnalyticsView } from "./use-analytics-view";
import { useDashboardActions } from "./use-dashboards";

/**
 * What the analytics dialogs and menus do: each saves through the dashboard
 * mutations, closes its dialog, says what happened, and moves the page where
 * it should be.
 */
export function useDashboardCommands() {
  const router = useRouter();
  const { dash, dashboard } = useAnalyticsView();
  const actions = useDashboardActions();
  const dialogs = useDashboardDialogs;
  const layout = useDashboardLayout;

  const saveChart = async (spec: ChartSpec) => {
    if (!dashboard) return;
    const editing = dialogs.getState().builder?.editing ?? false;
    try {
      await actions.saveChart(dashboard, spec);
      dialogs.getState().closeBuilder();
      toast.success(editing ? "Chart updated" : `Added to ${dashboard.name}`);
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't save the chart"));
    }
  };

  const removeChart = async (chartId: string) => {
    if (!dashboard) return;
    try {
      await actions.removeChart(dashboard, chartId);
      dialogs.getState().closeBuilder();
      toast.success("Chart removed");
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't remove the chart"));
    }
  };

  /** Creates a dashboard; `startFrom` copies a built-in page's chart cards into it. */
  const confirmName = async (name: string, startFrom?: BuiltInDashboardId) => {
    const { naming } = dialogs.getState();
    try {
      if (naming?.mode === "rename") {
        await actions.update.mutateAsync({
          id: naming.target.id,
          body: { name },
        });
        toast.success("Renamed");
      } else {
        const created = await actions.create.mutateAsync({
          name,
          charts: startFrom ? builtInCharts(startFrom) : undefined,
        });
        router.push(`/analytics/${created.id}`);
      }
      dialogs.getState().closeNaming();
    } catch (e) {
      if (isDashboardLimitError(e)) {
        dialogs.getState().closeNaming();
        dialogs.getState().openLimit();
        return;
      }
      toast.error(errorMessage(e, "Couldn't save the dashboard"));
    }
  };

  const confirmDelete = async () => {
    const { deleting: target } = dialogs.getState();
    if (!target) return;
    dialogs.getState().closeDelete();
    try {
      await actions.remove.mutateAsync(target.id);
      toast.success(`“${target.name}” deleted`);
      if (dash === target.id) router.push("/analytics/all");
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't delete the dashboard"));
    }
  };

  const duplicate = async (d: DashboardSummary) => {
    try {
      const copy = await actions.duplicate.mutateAsync(d.id);
      toast.success(`Made “${copy.name}”`);
    } catch (e) {
      if (isDashboardLimitError(e)) return dialogs.getState().openLimit();
      toast.error(errorMessage(e, "Couldn't duplicate the dashboard"));
    }
  };

  /** Saves the rearranged layout, then leaves edit mode. */
  const saveLayout = async () => {
    const { draft } = layout.getState();
    if (!dashboard || !draft) return;
    try {
      await actions.update.mutateAsync({
        id: dashboard.id,
        body: { charts: draft },
      });
      layout.getState().end();
      toast.success("Layout saved");
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't save the layout"));
    }
  };

  return {
    saveChart,
    removeChart,
    confirmName,
    confirmDelete,
    duplicate,
    saveLayout,
    savingChart: actions.update.isPending,
    savingName: actions.create.isPending || actions.update.isPending,
  };
}
