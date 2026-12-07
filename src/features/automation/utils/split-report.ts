/*
 * The A/B split section of the journey report: `splits[]` on
 * `GET /automations/:id/stats` read into typed reports, and each report's
 * recommendation said in plain words. Pure, so every status is tested
 * without rendering.
 */
export {
  describeRecommendation,
  describeWinnerMetric,
  WINNER_METRIC_LABEL,
} from "@/automation/utils/split-report-describe";
export type { WinnerMetricOption } from "@/automation/utils/split-report-options";
export {
  splitTitles,
  winnerMetricChoice,
  winnerMetricOptions,
  winnerMetricPatch,
} from "@/automation/utils/split-report-options";
export {
  readSplitReports,
  readWinnerMetric,
} from "@/automation/utils/split-report-read";
