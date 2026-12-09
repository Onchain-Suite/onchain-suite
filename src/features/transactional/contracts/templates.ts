/*
 * Wire contracts for transactional email templates (`/emails/templates`).
 * Mirrors the "Full transactional email on staging" brief, NEW 1 (2 Dec 2026),
 * and the dashboard-reads note appended to it. Types only.
 *
 * A template has one editable draft and any number of published versions. A
 * version is frozen: sends name a version (or take the latest), so editing the
 * draft never changes mail that is already going out.
 */

/** A `{{ name }}` the template expects. */
export interface TemplateVariable {
  name: string;
  /** A send without it is refused (`422 TEMPLATE_VARIABLE_MISSING`). */
  required: boolean;
  /** Used when the send does not pass the variable. */
  default: string | null;
}

/** The content of a draft or a version. `html` or `text` (or both) is set. */
export interface TemplateContent {
  subject: string;
  html: string | null;
  text: string | null;
  variables: TemplateVariable[];
  /**
   * The inbox preview line (backend #1151, 2026-12-09). Absent (undefined) on
   * a backend without it; null when it is served but empty.
   */
  preheader?: string | null;
  /** The layout wrapping `html` (backend #1152). Absent on a backend
   *  without layouts; null when the draft has none. */
  layout_id?: string | null;
}

/**
 * Required notices (receipts, codes, security alerts) always send. Optional
 * ones are factual updates a person may turn off. Draft T2: absent until served.
 */
export type NoticeClass = "required" | "optional";

export interface EmailTemplate {
  id: string;
  name: string;
  /** `[a-z0-9-_]{1,64}`, unique per workspace. Usable wherever the id is. */
  alias: string | null;
  draft: TemplateContent;
  /** The newest published version, or null if it was never published. */
  latest_version: number | null;
  created_at: string;
  updated_at: string;
  /** Set once archived; its versions stay readable for old sends. */
  archived_at: string | null;
  /** Draft T2. Absent until the backend serves it. */
  notice?: NoticeClass;
}

/** A row of `GET /emails/templates`. */
export type TemplateSummary = Omit<EmailTemplate, "draft"> & {
  subject: string;
  /*
   * Backend #1150 (T1, 2026-12-09). Each is absent on an older backend; the
   * table shows its column only when it is there.
   */
  has_html?: boolean;
  has_text?: boolean;
  /** The draft differs from `latest_version`. */
  has_unpublished_changes?: boolean;
  /** Live emails by this template that went out in the last 30 days. */
  sent_30d?: number;
};

/** `GET /emails/templates` → `data`. Cursor pagination, like the email log. */
export interface TemplateListPage {
  data: TemplateSummary[];
  has_more: boolean;
  next_cursor: string | null;
}

/** A frozen, published version: `POST …/publish` returns one. */
export interface TemplateVersion extends TemplateContent {
  version: number;
  published_at: string;
}

/** `POST /emails/templates`. */
export interface CreateTemplateInput {
  name: string;
  alias?: string;
  subject: string;
  html?: string;
  text?: string;
  variables?: { name: string; required?: boolean; default?: string }[];
  /** Draft T2/T3: send only when the backend serves them. */
  preheader?: string | null;
  notice?: NoticeClass;
  layout_id?: string | null;
}

/** `PATCH /emails/templates/:idOrAlias`: edits the draft only. */
export type UpdateTemplateInput = Partial<CreateTemplateInput>;

/** `POST /emails/templates/:idOrAlias/validate`. Renders, sends nothing. */
export interface ValidateTemplateInput {
  variables?: Record<string, string>;
  /** Omit to render the saved draft (the editor saves before it previews). */
  version?: number;
}

/** A warning about the rendered result, e.g. an OTP detection rule broken. */
export interface TemplateWarning {
  code: string | null;
  message: string;
}

/** `POST …/validate` → `data`. */
export interface TemplateRender {
  subject: string;
  html: string | null;
  text: string | null;
  /** Required variables with no value and no default. */
  missing: string[];
  /** Variables passed that the template does not declare. */
  unknown: string[];
  warnings: TemplateWarning[];
}

/**
 * `POST /emails/templates/:idOrAlias/test` (dashboard session only). Sends ONE
 * email to `to`, which must be an active member of the workspace (or, once
 * draft T6 is served, a simulator address). Renders the draft unless `version`.
 */
export interface SendTemplateTestInput {
  to: string;
  from?: string;
  variables?: Record<string, string>;
  version?: number;
}
