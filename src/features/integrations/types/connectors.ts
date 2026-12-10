/**
 * What the UI needs to know to connect one backend connector: its credential
 * fields, how it connects, and what it can do once connected. UI types; the
 * wire shapes are in ../contracts/connections.ts.
 */

export interface ConnectorField {
  /** The key the backend reads from the `PUT` body. */
  key: string;
  label: string;
  /** Secrets render as password inputs and are never echoed back. A
   *  `select` offers `options` and nothing else. */
  type: "secret" | "text" | "select";
  required: boolean;
  /** The choices of a `select` field. */
  options?: ConnectorFieldOption[];
  /** What the field starts as, e.g. a select's usual choice. */
  defaultValue?: string;
  /** A credential that can span lines (a PEM key): a textarea, not a
   *  one-line input. */
  multiline?: boolean;
  hint?: string;
  placeholder?: string;
}

export interface ConnectorFieldOption {
  value: string;
  label: string;
}

/** What a connected connector can be asked to do. */
export type ConnectorAction =
  /** A pull of people or wallets (Privy, Clerk, Fireblocks, Formo, a subgraph). */
  | "identity-sync"
  /** A pull of rows (a Dune query, a Google Sheet, an RPC log read). */
  | "data-sync"
  /** A migration of subscribers into a list, run in the background. */
  | "migrate"
  /** Braze, Customer.io, Iterable: one background export, polled. */
  | "migrate-async"
  /** Nothing to run: data arrives through the SDK or a webhook. */
  | "none";

/** How a paged migration continues from one slice to the next. */
export type MigrationPaging = "rerun" | "page" | "cursor";

export interface ConnectorDef {
  /** The backend connector id (`/organization/connections/:id`). */
  id: string;
  label: string;
  /**
   * `sdk`: nothing to paste. The vendor has no user API, so wallets arrive
   * through our SDK; the entry stays so a key an org saved before keeps its
   * label and connected state.
   */
  connect: "paste" | "oauth" | "sdk";
  fields: ConnectorField[];
  action: ConnectorAction;
  /** Path segment under `/organization/integrations/` when it differs from
   *  `id` (Google Sheets is `googlesheets` but syncs at `google-sheets`). */
  route?: string;
  paging?: MigrationPaging;
  /** The server also runs this sync on its own every six hours. */
  scheduled?: boolean;
  /** Where to get the credential, shown under the form. */
  where?: string;
  /** What a sync of this source does, when the generic sentence is not true of it. */
  intro?: string;
}

/** Where an identity provider's webhooks are set up, for the live-updates steps. */
export interface IdentityWebhookVendor {
  /** The path through the provider's dashboard to its webhooks page. */
  where: string;
  /** What the signing secret looks like, when the provider says. */
  secretPrefix?: string;
}
