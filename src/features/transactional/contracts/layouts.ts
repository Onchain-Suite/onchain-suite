/*
 * Wire contract for transactional layouts (`/emails/layouts`): shared HTML
 * wrapped around a template's HTML part. Served on staging since backend #1152
 * (2026-12-09; T3 in migration/transactional-api-draft.md). The page still
 * probes the list route, so a backend without it hides layouts. Types only.
 */

export interface EmailLayout {
  id: string;
  name: string;
  /** Holds `{{{ content }}}` exactly once: where the template's HTML goes. */
  html: string;
  /** Live templates whose draft uses it. */
  used_by: number;
  created_at: string;
  updated_at: string;
}

/** `POST /emails/layouts`; `PATCH` takes any of the two. */
export interface SaveLayoutInput {
  name: string;
  html: string;
}
