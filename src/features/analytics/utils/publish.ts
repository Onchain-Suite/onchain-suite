import type { Dashboard } from "../contracts";

interface PublishSummary {
  /** What the link will show, for the dialog's sentence. */
  what: string;
  /** A custom dashboard with no charts has nothing to publish. */
  nothing: boolean;
}

export function publishSummary(dashboard: Dashboard): PublishSummary {
  const added = dashboard.charts.length;
  const what = dashboard.builtIn
    ? `The ${dashboard.name} tab's charts${added ? ` and ${added} you added` : ""}`
    : `${added} chart${added === 1 ? "" : "s"}`;
  return { what, nothing: !dashboard.builtIn && added === 0 };
}
