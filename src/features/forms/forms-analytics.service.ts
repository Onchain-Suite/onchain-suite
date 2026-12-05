import { isJsonObject } from "@/lib/utils";

import type { FormAnalyticsFunnel, FormAnalyticsRange } from "./contracts";
import { request } from "./forms-http";

export const formsAnalyticsService = {
  /**
   * Funnel analytics for the Performance view. Views/starts need a backend that
   * tracks the hosted page's view + first-interaction events (not deployed yet),
   * so each field is parsed only when present and left undefined otherwise - the
   * UI shows an honest "not tracked yet" rather than a fabricated number. A
   * missing endpoint returns an empty funnel instead of throwing, so Performance
   * still renders with just completions.
   */
  getFormAnalytics(
    id: string,
    range: FormAnalyticsRange,
    orgId?: string
  ): Promise<FormAnalyticsFunnel> {
    const num = (v: unknown): number | undefined =>
      typeof v === "number" && Number.isFinite(v) ? v : undefined;
    return request<unknown>(
      { method: "GET", url: `/forms/${id}/analytics`, params: { range } },
      orgId
    )
      .then((payload): FormAnalyticsFunnel => {
        const root = isJsonObject(payload) ? payload : {};
        return {
          views: num(root.views),
          starts: num(root.starts),
          completions: num(root.completions),
          bySource: Array.isArray(root.bySource)
            ? root.bySource
                .filter(
                  (s): s is { source: string; views: number } =>
                    isJsonObject(s) &&
                    typeof s.source === "string" &&
                    typeof s.views === "number"
                )
                .map((s) => ({ source: s.source, views: s.views }))
            : undefined,
          biggestDropOff:
            typeof root.biggestDropOff === "string"
              ? root.biggestDropOff
              : undefined,
          // Double-opt-in funnel (GET /forms/:id/analytics): the opt-in
          // analysis - Submitted → Confirmation sent → Confirmed → Pending.
          doubleOptIn:
            typeof root.doubleOptIn === "boolean"
              ? root.doubleOptIn
              : undefined,
          submissions: num(root.submissions),
          confirmationsSent: num(root.confirmationsSent),
          confirmed: num(root.confirmed),
          pendingConfirmation: num(root.pendingConfirmation),
          range,
        };
      })
      .catch((): FormAnalyticsFunnel => ({ range }));
  },
};
