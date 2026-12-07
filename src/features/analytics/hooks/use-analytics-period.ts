import { createContext, use } from "react";

import { DEFAULT_PERIOD } from "../constants/period";
import type { AnalyticsPeriod } from "../contracts";

/**
 * The period every card on screen reads. The app's page sets it from the URL
 * (or the dashboard's own period); a published link sets the period it was
 * published with. Cards read it here instead of taking it as a prop.
 */
export const AnalyticsPeriodContext =
  createContext<AnalyticsPeriod>(DEFAULT_PERIOD);

export function useAnalyticsPeriod(): AnalyticsPeriod {
  return use(AnalyticsPeriodContext);
}
