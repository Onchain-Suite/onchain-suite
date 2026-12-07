import type { Dashboard } from "../contracts";
import { DEFAULT_DASHBOARDS, defaultFor } from "./gallery";

interface ViewHeadingInput {
  isIndex: boolean;
  dashboard: Dashboard | null;
  isLoading: boolean;
  customCount: number;
}

interface ViewHeading {
  heading: string;
  /** The header's one sentence: what this view answers. */
  sub?: string;
}

/** The analytics page's title and sentence for what is open. */
export function viewHeading({
  isIndex,
  dashboard,
  isLoading,
  customCount,
}: ViewHeadingInput): ViewHeading {
  if (isIndex) {
    const own = customCount
      ? ` and ${customCount} of your own`
      : ". Make your own for a team, a launch or a weekly review";
    return {
      heading: "Analytics",
      sub: `${DEFAULT_DASHBOARDS.length} default dashboards${own}.`,
    };
  }
  if (!dashboard) {
    return { heading: isLoading ? "Analytics" : "Dashboard not found" };
  }
  const group = dashboard.builtIn ? defaultFor(dashboard.id) : undefined;
  return { heading: group?.name ?? dashboard.name, sub: group?.desc };
}
