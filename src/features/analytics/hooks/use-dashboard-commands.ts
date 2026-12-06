"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type { ChartSpec, DashboardSummary } from "../contracts";
import { useDashboardDialogs } from "../stores/dashboard-dialogs.store";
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
    await actions.removeChart(dashboard, chartId);
    dialogs.getState().closeBuilder();
    toast.success("Chart removed");
  };

  const confirmName = async (name: string) => {
    const { naming } = dialogs.getState();
    try {
      if (naming?.mode === "rename") {
        await actions.update.mutateAsync({
          id: naming.target.id,
          body: { name },
        });
        toast.success("Renamed");
      } else {
        const created = await actions.create.mutateAsync(name);
        router.push(`/analytics/${created.id}`);
      }
      dialogs.getState().closeNaming();
    } catch (e) {
      toast.error(errorMessage(e, "Couldn't save the dashboard"));
    }
  };

  const confirmDelete = async () => {
    const { deleting: target } = dialogs.getState();
    if (!target) return;
    dialogs.getState().closeDelete();
    await actions.remove.mutateAsync(target.id);
    toast.success(`“${target.name}” deleted`);
    if (dash === target.id) router.push("/analytics/all");
  };

  const duplicate = async (d: DashboardSummary) => {
    const copy = await actions.duplicate.mutateAsync(d.id);
    toast.success(`Made “${copy.name}”`);
  };

  return {
    saveChart,
    removeChart,
    confirmName,
    confirmDelete,
    duplicate,
    savingChart: actions.update.isPending,
    savingName: actions.create.isPending || actions.update.isPending,
  };
}
