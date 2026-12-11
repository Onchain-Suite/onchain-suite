import type { BuiltInDashboardId } from "../contracts";

export interface BuiltInPage {
  id: BuiltInDashboardId;
  name: string;
  /** The one sentence under the page title: what this page answers. */
  desc: string;
}

/**
 * The built-in dashboards: one page each, no tabs inside. A workspace can add
 * charts to a built-in page; its default cards stay as they are.
 */
export const BUILT_IN_PAGES: readonly BuiltInPage[] = [
  {
    id: "overview",
    name: "Overview",
    desc: "Your headline numbers: who you reached, what was sent, and what people did next.",
  },
  {
    id: "engagement",
    name: "Engagement",
    desc: "What people opened, viewed and clicked, by channel and by segment.",
  },
  {
    id: "conversions",
    name: "Conversions",
    desc: "What people did after a message, and which events counted.",
  },
  {
    id: "retention",
    name: "Retention",
    desc: "Who is staying: lifecycle stages, and how each cohort holds up.",
  },
];

export const builtInPage = (id: string): BuiltInPage | undefined =>
  BUILT_IN_PAGES.find((p) => p.id === id);
