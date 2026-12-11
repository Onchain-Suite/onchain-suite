import { BUILT_IN_PAGES, builtInPage } from "../constants/built-in-pages";
import type { Dashboard } from "../contracts";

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
      sub: `${BUILT_IN_PAGES.length} built-in dashboards${own}.`,
    };
  }
  if (!dashboard) {
    return { heading: isLoading ? "Analytics" : "Dashboard not found" };
  }
  const page = dashboard.builtIn ? builtInPage(dashboard.id) : undefined;
  return { heading: page?.name ?? dashboard.name, sub: page?.desc };
}
