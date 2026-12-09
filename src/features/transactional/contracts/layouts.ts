/*
 * Wire contract for transactional layouts (`/emails/layouts`): shared HTML
 * wrapped around a template's HTML part. Draft T3 in
 * migration/transactional-api-draft.md (2026-12-09), not served yet: the page
 * probes the list route and shows layouts only once it answers. Types only.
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
