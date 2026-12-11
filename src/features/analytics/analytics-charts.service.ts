import { apiClient } from "@/lib/api-client";

import { orgHeaders, unwrapEnvelope } from "./analytics-http.service";
import type {
  AnalyticsPeriod,
  Catalog,
  ChartDataQuery,
  ChartDataResponse,
} from "./contracts";

/** The data points a chart can show, and the numbers behind a page of charts. */
export const analyticsChartsApi = {
  async catalog(): Promise<Catalog> {
    const r = await apiClient.get("/analytics/catalog", {
      headers: orgHeaders(),
    });
    return unwrapEnvelope<Catalog>(r.data);
  },
  async chartData(
    period: AnalyticsPeriod,
    charts: ChartDataQuery[]
  ): Promise<ChartDataResponse> {
    const r = await apiClient.post(
      "/analytics/charts/data",
      { period, charts },
      { headers: orgHeaders() }
    );
    return unwrapEnvelope<ChartDataResponse>(r.data);
  },
};
