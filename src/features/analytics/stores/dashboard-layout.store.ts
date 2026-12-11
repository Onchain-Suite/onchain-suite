import { create } from "zustand";

import type { ChartSpan, ChartSpec } from "../contracts";
import { withoutChart, withSpan } from "../utils/layout";

interface DashboardLayoutState {
  /** The charts as being rearranged; null when the page is not being edited. */
  draft: ChartSpec[] | null;
  begin: (charts: readonly ChartSpec[]) => void;
  setOrder: (charts: ChartSpec[]) => void;
  setSpan: (id: string, span: ChartSpan) => void;
  remove: (id: string) => void;
  end: () => void;
}

/**
 * The layout being edited on a custom dashboard. The page, the toolbar and the
 * tiles all read it, so it lives here rather than being passed down. Nothing is
 * saved until Done: Cancel just drops the draft.
 */
export const useDashboardLayout = create<DashboardLayoutState>()((set) => ({
  draft: null,
  begin: (charts) => set({ draft: [...charts] }),
  setOrder: (charts) => set({ draft: charts }),
  setSpan: (id, span) =>
    set((s) => (s.draft ? { draft: withSpan(s.draft, id, span) } : s)),
  remove: (id) =>
    set((s) => (s.draft ? { draft: withoutChart(s.draft, id) } : s)),
  end: () => set({ draft: null }),
}));
