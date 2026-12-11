import { create } from "zustand";

import type { ChartSpec, DashboardSummary } from "../contracts";
import { newChartSpec } from "../utils/chart-spec";

export interface ChartDraftTarget {
  spec: ChartSpec;
  editing: boolean;
}

export type NamingTarget =
  { mode: "new" } | { mode: "rename"; target: DashboardSummary };

interface DashboardDialogsState {
  builder: ChartDraftTarget | null;
  naming: NamingTarget | null;
  deleting: DashboardSummary | null;
  publishing: boolean;
  /** The custom dashboard limit dialog. */
  limit: boolean;
  openNewChart: () => void;
  editChart: (spec: ChartSpec) => void;
  closeBuilder: () => void;
  openNewDashboard: () => void;
  openRename: (target: DashboardSummary) => void;
  closeNaming: () => void;
  openDelete: (target: DashboardSummary) => void;
  closeDelete: () => void;
  setPublishing: (open: boolean) => void;
  openLimit: () => void;
  closeLimit: () => void;
  reset: () => void;
}

const CLOSED = {
  builder: null,
  naming: null,
  deleting: null,
  publishing: false,
  limit: false,
};

/**
 * Which analytics dialog is open, and on what. The tab bar, the gallery, the
 * header and the cards open them; the dialogs read it. A store, because those
 * are far apart in the tree.
 */
export const useDashboardDialogs = create<DashboardDialogsState>()((set) => ({
  ...CLOSED,
  openNewChart: () =>
    set({ builder: { spec: newChartSpec(), editing: false } }),
  editChart: (spec) => set({ builder: { spec, editing: true } }),
  closeBuilder: () => set({ builder: null }),
  openNewDashboard: () => set({ naming: { mode: "new" } }),
  openRename: (target) => set({ naming: { mode: "rename", target } }),
  closeNaming: () => set({ naming: null }),
  openDelete: (target) => set({ deleting: target }),
  closeDelete: () => set({ deleting: null }),
  setPublishing: (open) => set({ publishing: open }),
  openLimit: () => set({ limit: true }),
  closeLimit: () => set({ limit: false }),
  reset: () => set(CLOSED),
}));
