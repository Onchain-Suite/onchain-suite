import { PRIVATE_ROUTES } from "@/config/app-routes";

import type { DashboardLimits, SetupRequirement } from "../contracts";

export interface SetupStep {
  /** What the workspace has to have, in a clause ("a tracked contract"). */
  needs: string;
  /** The link's words. */
  action: string;
  href: string;
}

/** Where a workspace goes to meet each requirement of a data point. */
export const SETUP_STEPS: Record<SetupRequirement, SetupStep> = {
  in_app_push: {
    needs: "in-app push set up",
    action: "Set up in-app push",
    href: PRIVATE_ROUTES.INTEGRATIONS,
  },
  conversion_events: {
    needs: "conversion events chosen",
    action: "Choose conversion events",
    href: PRIVATE_ROUTES.SETTINGS,
  },
  tracked_contract: {
    needs: "a tracked contract",
    action: "Connect a contract",
    href: PRIVATE_ROUTES.INTEGRATIONS,
  },
  revenue_setup: {
    needs: "a contract fee or revenue events",
    action: "Set up revenue",
    href: PRIVATE_ROUTES.SETTINGS,
  },
};

/** Used until the catalog loads; the server's numbers replace these. */
export const DEFAULT_DASHBOARD_LIMITS: DashboardLimits = {
  maxCharts: 12,
  maxTables: 3,
  tableRows: 10,
};
