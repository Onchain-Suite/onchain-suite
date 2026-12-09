/* Where each part of Transactional lives, and how old links find it. Pure. */

/*
 * The four tabs of the 2.7 demo: Templates (the landing tab), Triggers,
 * Message log and Settings. A template has a page of its own under
 * /templates/<id or alias>, so it can be linked to and Back leaves it.
 */
export const TRANSACTIONAL_ROUTES = {
  TEMPLATES: "/transactional",
  TEMPLATE: (idOrAlias: string) =>
    `/transactional/templates/${encodeURIComponent(idOrAlias)}`,
  TRIGGERS: "/transactional/triggers",
  LOGS: "/transactional/logs",
  SETTINGS: "/transactional/settings",
} as const;

/**
 * Addresses from before the 2.7 layout and where they go now: the template
 * list moved to the section root, and one-time codes are a way to send, so
 * they live in Triggers.
 */
export const LEGACY_ROUTES: Record<string, string> = {
  "/transactional/templates": TRANSACTIONAL_ROUTES.TEMPLATES,
  "/transactional/one-time-codes": `${TRANSACTIONAL_ROUTES.TRIGGERS}#codes`,
};

/** Where API keys and sending domains are managed (Integrations tabs). */
export const API_KEYS_HREF = "/integrations?tab=api";
export const WEBHOOKS_HREF = "/integrations?tab=webhooks";
export const DOMAINS_HREF = "/integrations?tab=channels&channel=email";

export type TransactionalSection =
  "templates" | "triggers" | "logs" | "settings";

const SECTION_PATHS: [TransactionalSection, string][] = [
  ["triggers", TRANSACTIONAL_ROUTES.TRIGGERS],
  ["logs", TRANSACTIONAL_ROUTES.LOGS],
  ["settings", TRANSACTIONAL_ROUTES.SETTINGS],
];

/** The section path of each tab, so the tab bar can link to it. */
export const SECTION_HREF: Record<TransactionalSection, string> = {
  templates: TRANSACTIONAL_ROUTES.TEMPLATES,
  triggers: TRANSACTIONAL_ROUTES.TRIGGERS,
  logs: TRANSACTIONAL_ROUTES.LOGS,
  settings: TRANSACTIONAL_ROUTES.SETTINGS,
};

/**
 * The tab a path belongs to. A template's own page is Templates, and so is
 * anything unknown under the section.
 */
export function sectionForPath(pathname: string | null): TransactionalSection {
  const path = (pathname ?? "").replace(/\/+$/, "");
  for (const [section, prefix] of SECTION_PATHS) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return section;
  }
  return "templates";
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
