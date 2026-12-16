import type { LeadRoutingView } from "./lead-routing";

/**
 * WordPress form plugins posting to a webhook, per onchain-backend
 * `wordpress/contracts/wordpress.contract.ts` and API.md "WordPress forms"
 * (onchain-backend PR 1217, 2026-12-15). One URL and key per workspace;
 * nothing of ours is installed in WordPress. Settings live under
 * `/organization/integrations/wordpress`, OWNER/ADMIN only. Types only.
 */

/** The plugin a test submission looked like, guessed from its shape.
 *  WPForms and Contact Form 7 post flat maps, so they read as `generic`. */
export type WordPressTestPlugin =
  "elementor" | "gravity_forms" | "fluent_forms" | "formidable" | "generic";

/** `granted`: an opt-in field was ticked; `declined`: present, unticked;
 *  `absent`: no opt-in field on the form. */
export type WordPressTestOptIn = "granted" | "declined" | "absent";

/** What the last `?test=1` submission contained. Field keys only, never a
 *  value. */
export interface WordPressTestSummary {
  at: string;
  plugin: WordPressTestPlugin;
  /** The key to route this form by (`PUT .../forms/:formKey`). */
  formKey: string;
  formName: string | null;
  emailFound: boolean;
  walletFound: boolean;
  nameFound: boolean;
  phoneFound: boolean;
  optIn: WordPressTestOptIn;
  /** Keys of the fields received (at most 40), to help map a form. */
  fieldKeys: string[];
  /** False when a real submission like it would be refused (no email and
   *  no wallet). */
  wouldStore: boolean;
}

/** `GET` (null before it exists), `POST` (creates or returns the existing
 *  one) and `POST .../rotate` on `.../wordpress/endpoint`. */
export interface WordPressEndpoint {
  /** `${API}/api/v1/integrations/wordpress/submissions/wpk_...`. The token in
   *  it is the real secret: the key can be visible in page HTML. */
  url: string;
  /** Sent as `X-OnchainSuite-Key`, or as an `onchainsuite_key` (or `key`)
   *  body field, or as HTTP Basic user or password. */
  key: string;
  createdAt: string;
  /** Leads stored (duplicates, tests, refused and failed submissions
   *  excluded). Kept across a rotate; reset by a delete. */
  deliveries: number;
  lastDeliveryAt: string | null;
  lastTestAt: string | null;
  lastTest: WordPressTestSummary | null;
  /** Code of the last refused or failed submission (see
   *  `WordPressDeliveryErrorCode`), cleared by the next stored lead. */
  lastError: string | null;
  lastErrorAt: string | null;
}

/** `GET .../wordpress/status`: the endpoint's counters without the key. */
export interface WordPressStatus {
  /** An endpoint exists. */
  connected: boolean;
  deliveries: number;
  lastDeliveryAt: string | null;
  lastTestAt: string | null;
  lastTest: WordPressTestSummary | null;
  lastError: string | null;
  lastErrorAt: string | null;
  /** Forms seen or set up (the default excluded). */
  forms: number;
  /** Leads stored over every form: submissions, not people. */
  leads: number;
}

/** One form's rule, ADDED to the default for its submissions.
 *  `PUT .../wordpress/forms/:formKey` answers this. */
export interface WordPressForm extends LeadRoutingView {
  /** The plugin's form id, the `?form=` value, or `default`; prefixed
   *  `<site>:` when the URL carries `?site=`. 1 to 64 of
   *  `A-Z a-z 0-9 _ . : -`. */
  formKey: string;
  name: string | null;
  /** Leads stored on this form (submissions, not distinct people). */
  leads: number;
  lastLeadAt: string | null;
}

/** `GET .../wordpress/forms`. A form appears with its first stored
 *  submission, or once it is routed. */
export interface WordPressFormsView {
  /** Applies to every form. `PUT .../wordpress/routing` answers this. */
  default: LeadRoutingView;
  forms: WordPressForm[];
}

/** The `code` on a failed WordPress settings call. */
export type WordPressErrorCode =
  /** 400: a bad routing body or form key. */
  "WORDPRESS_INVALID";

/** What `lastError` can hold: why the last submission was refused or
 *  failed (API.md "POST /integrations/wordpress/submissions/:token" and the
 *  shared lead capture rules). */
export type WordPressDeliveryErrorCode =
  | "WORDPRESS_KEY_MISMATCH"
  | "WORDPRESS_BODY_INVALID"
  | "WORDPRESS_NO_IDENTITY"
  | "WORDPRESS_REFUSED"
  | "WORDPRESS_RETRY"
  /** A lead could not be written and waits for the background retry. */
  | "LEAD_REPLAY_QUEUED"
  /** The background retry gave up after about an hour: the lead is lost. */
  | "WORDPRESS_REPLAY_FAILED";
