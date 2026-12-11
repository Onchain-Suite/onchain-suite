import { PRIVATE_ROUTES } from "@/config/app-routes";

/** One step of the trail. The current page is the last one and has no `href`. */
export interface Crumb {
  label: string;
  href?: string;
}

// "Home" in the authenticated shell is the dashboard, not the marketing landing.
const HOME: Required<Crumb> = { label: "Home", href: PRIVATE_ROUTES.DASHBOARD };

/** Page names the address does not carry, keyed by the id in the path. */
export type PageNames = Readonly<Record<string, string>>;

/**
 * The built-in dashboards, which have no entry in the saved list. Mirrors the
 * built-in pages of the analytics feature (`constants/built-in-pages.ts`).
 */
const BUILT_IN_DASHBOARDS: PageNames = {
  overview: "Overview",
  engagement: "Engagement",
  conversions: "Conversions",
  retention: "Retention",
};

interface Section {
  /** The section's root path; everything under it belongs to the section. */
  prefix: string;
  label: string;
  /**
   * The name of a page one level down, from the path after the prefix
   * (`/new`, `/abc123`). Null when that path is still the section itself, as
   * with a tab that lives in the address. `names` holds names the address
   * cannot carry (a dashboard's), by the id in the path.
   */
  child?: (rest: string, names: PageNames) => string | null;
}

/**
 * Every section of the signed-in app. Labels match the sidebar, so the trail
 * and the nav never name one place two ways (`/automations` reads "Loops").
 */
const SECTIONS: Section[] = [
  { prefix: "/inbox", label: "Inbox" },
  {
    prefix: "/audience",
    label: "Audience",
    child: (rest) =>
      rest.startsWith("/import-export") ? "Import and export" : "Contact",
  },
  {
    prefix: "/campaigns",
    label: "Campaigns",
    child: (rest) => {
      if (rest.startsWith("/new")) return "New campaign";
      if (rest.startsWith("/editor")) return "Email editor";
      if (rest.startsWith("/lists")) return "Lists";
      return "Campaign";
    },
  },
  {
    prefix: "/automations",
    label: "Loops",
    child: (rest) => (rest.startsWith("/new") ? "New Loop" : "Loop"),
  },
  { prefix: "/forms", label: "Forms", child: () => "Form" },
  {
    prefix: "/analytics",
    label: "Analytics",
    // `/analytics/all` is the gallery, the section itself; every other id is
    // one dashboard: a built-in page, or one a workspace made.
    child: (rest, names) => {
      const id = rest.split("/")[1] ?? "";
      if (!id || id === "all") return null;
      return names[id] ?? BUILT_IN_DASHBOARDS[id] ?? "Dashboard";
    },
  },
  {
    prefix: "/intelligence",
    label: "Intelligence",
    child: (rest) => {
      if (rest.startsWith("/segments/create")) return "New segment";
      if (rest.startsWith("/segments")) return "Segment";
      if (rest.startsWith("/reports")) return "Report";
      return null;
    },
  },
  { prefix: "/integrations", label: "Integrations" },
  {
    prefix: "/transactional",
    label: "Transactional",
    // Overview, Logs, Templates, One-time codes and Settings are tabs of one
    // section; only a single template is a page under it.
    child: (rest) => (/^\/templates\/[^/]+/.test(rest) ? "Template" : null),
  },
  {
    prefix: "/settings",
    label: "Settings",
    child: (rest) => (rest.startsWith("/company") ? "Company" : null),
  },
];

const under = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * The trail for a route in the dashboard shell (2.7): always "Home /" first,
 * because Home is the reflex for going back, then the section, then the page
 * inside it. On Home itself the trail is the single word, since "Home / Home"
 * says nothing twice. A route no section claims still gets the way home.
 */
export function breadcrumbsFor(
  pathname: string,
  names: PageNames = {}
): Crumb[] {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (under(path, PRIVATE_ROUTES.DASHBOARD)) return [{ label: HOME.label }];

  const section = SECTIONS.find((s) => under(path, s.prefix));
  if (!section) return [HOME];

  const rest = path.slice(section.prefix.length);
  const page = rest.length > 1 ? (section.child?.(rest, names) ?? null) : null;
  if (page === null) return [HOME, { label: section.label }];
  return [
    HOME,
    { label: section.label, href: section.prefix },
    { label: page },
  ];
}
