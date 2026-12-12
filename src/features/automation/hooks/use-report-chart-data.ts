import { useMemo } from "react";

import type { AutomationReportRow } from "../automation-report.service";
import {
  buildCapturedData,
  buildEngagementData,
  buildFunnelData,
  type CapturedChartData,
  type EngagementBar,
  type FunnelStage,
} from "../utils/report-charts";

/** Memoised chart-ready series for the Stats tab's report charts. */
export const useFunnelChartData = (
  delivered: number,
  opened: number,
  clicked: number
): FunnelStage[] =>
  useMemo(
    () => buildFunnelData(delivered, opened, clicked),
    [delivered, opened, clicked]
  );

export const useCapturedChartData = (
  rows: readonly AutomationReportRow[],
  limit?: number
): CapturedChartData =>
  useMemo(() => buildCapturedData(rows, limit), [rows, limit]);

export const useEngagementChartData = (
  rows: readonly AutomationReportRow[],
  limit?: number
): EngagementBar[] =>
  useMemo(() => buildEngagementData(rows, limit), [rows, limit]);
