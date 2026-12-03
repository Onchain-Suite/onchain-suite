/* Where each part of Transactional lives, and how old links find it. Pure. */

export const TRANSACTIONAL_ROUTES = {
  OVERVIEW: "/transactional",
  LOGS: "/transactional/logs",
  TEMPLATES: "/transactional/templates",
  TEMPLATE: (idOrAlias: string) =>
    `/transactional/templates/${encodeURIComponent(idOrAlias)}`,
  OTP: "/transactional/one-time-codes",
  SETTINGS: "/transactional/settings",
} as const;

/** Where API keys and sending domains are managed (Integrations tabs). */
export const API_KEYS_HREF = "/integrations?tab=api";
export const DOMAINS_HREF = "/integrations?tab=channels&channel=email";

export type TransactionalSection =
  "overview" | "logs" | "templates" | "otp" | "settings";

const SECTION_PATHS: [TransactionalSection, string][] = [
  ["logs", TRANSACTIONAL_ROUTES.LOGS],
  ["templates", TRANSACTIONAL_ROUTES.TEMPLATES],
  ["otp", TRANSACTIONAL_ROUTES.OTP],
  ["settings", TRANSACTIONAL_ROUTES.SETTINGS],
];

/** The section path of each tab, so the tab bar can link to it. */
export const SECTION_HREF: Record<TransactionalSection, string> = {
  overview: TRANSACTIONAL_ROUTES.OVERVIEW,
  logs: TRANSACTIONAL_ROUTES.LOGS,
  templates: TRANSACTIONAL_ROUTES.TEMPLATES,
  otp: TRANSACTIONAL_ROUTES.OTP,
  settings: TRANSACTIONAL_ROUTES.SETTINGS,
};

/**
 * The tab a path belongs to. A template's own page is still Templates; an
 * unknown path under the section falls back to Overview.
 */
export function sectionForPath(pathname: string | null): TransactionalSection {
  const path = (pathname ?? "").replace(/\/+$/, "");
  for (const [section, prefix] of SECTION_PATHS) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return section;
  }
  return "overview";
}

/**
 * Email logs used to be the `emails` tab of Integrations. A link to
 * `/integrations?tab=emails` now goes to the log in Transactional; any other
 * Integrations address is left alone (null).
 */
export function legacyEmailLogRedirect(
  params: Record<string, string | string[] | undefined>
): string | null {
  const { tab } = params;
  const value = Array.isArray(tab) ? tab[0] : tab;
  return value === "emails" ? TRANSACTIONAL_ROUTES.LOGS : null;
}
