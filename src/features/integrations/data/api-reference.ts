/*
 * The public Developer API, as the reference in the API tab lists it. Static:
 * it mirrors notes/product/docs-developer-api.md in the backend (the source for
 * docs.onchainsuite.com), so an endpoint is added here when it ships there.
 */

const PRODUCTION_API_BASE_URL = "https://api.onchainsuite.com/api/v1";

/**
 * The backend a key minted in this deployment belongs to: staging keys only
 * work against the staging API. NEXT_PUBLIC_BACKEND_URL when it is a full
 * http(s) URL (inlined at build), else production.
 */
export function publicApiBaseUrl(
  configured: string | undefined = process.env.NEXT_PUBLIC_BACKEND_URL
): string {
  const value = configured?.trim();
  if (!value || !/^https?:\/\//i.test(value)) return PRODUCTION_API_BASE_URL;
  return value.replace(/\/+$/, "");
}

export const API_BASE_URL = publicApiBaseUrl();
export const AUTH_HEADER = "Authorization: Bearer sk_live_…";

/** The header every delivery carries. Verified against the RAW body. */
export const SIGNATURE_HEADER =
  'X-OnChain-Signature: t=<unix>,v1=HMAC_SHA256(secret, "<t>.<rawBody>")';

export type ApiMethod = "GET" | "POST" | "PATCH";

export interface ApiEndpoint {
  /** Stable id, also the React key. */
  id: string;
  group: string;
  method: ApiMethod;
  path: string;
  /**
   * Which keys may call it. `write`: read_write only. `read`: read_write and
   * read_only (send_only is refused outside the Email API). `send`: read_write
   * and send_only, a send_only key only for emails it sent. `any`: every key.
   */
  scope: "read" | "write" | "send" | "any";
  summary: string;
  /** What to know before calling it, one line each. */
  notes?: string[];
  /** Example query string for a GET, without the leading `?`. */
  query?: string;
  /** Example JSON body for a POST. */
  body?: unknown;
}

export const API_ENDPOINTS: ApiEndpoint[] = [
  {
    id: "identify",
    group: "Contacts",
    method: "POST",
    path: "/identify",
    scope: "write",
    summary: "Link a wallet to the workspace, creating the contact if new.",
    notes: [
      "Wallet addresses only. It rejects email, phone or any other personal identifier: sending one would hand you the wallet-to-identity mapping your subscribers were told you cannot see.",
    ],
    body: { walletAddress: "0x…" },
  },
  {
    id: "contacts-upsert",
    group: "Contacts",
    method: "POST",
    path: "/contacts",
    scope: "write",
    summary:
      "Create or update a contact by email, wallet or your own id, with field values.",
    notes: [
      "At least one of email, walletAddress or externalId. An identifier the contact already holds differently is never overwritten: it comes back in `warnings`.",
      "Identifiers that point at two different contacts are a 409 IDENTITY_CONFLICT. They are never merged.",
      "A test key writes the values but starts no Loops.",
    ],
    body: {
      email: "ada@example.com",
      walletAddress: "0x…",
      fields: { points: 1050 },
    },
  },
  {
    id: "contacts-batch",
    group: "Contacts",
    method: "POST",
    path: "/contacts/batch",
    scope: "write",
    summary: "Create or update up to 1,000 contacts in one call.",
    notes: [
      "Each item is answered on its own in `results`: one bad item never fails the rest.",
      "`backfill: true` writes values and starts nothing.",
    ],
    body: { contacts: [{ walletAddress: "0x…", fields: { points: 10 } }] },
  },
  {
    id: "contacts",
    group: "Contacts",
    method: "GET",
    path: "/contacts",
    scope: "read",
    summary: "List contacts with their tags and channel reachability.",
    notes: ["limit is at most 200."],
    query: "page=1&limit=20",
  },
  {
    id: "events",
    group: "Events",
    method: "POST",
    path: "/events",
    scope: "write",
    summary:
      "Send one event. Events start Loops and build a contact's activity.",
    notes: [
      "The event name is the field `event`: lowercase letters, digits and _ . : - up to 64 characters.",
      "`contact` is required and needs at least one of walletAddress, email or externalId.",
      "An event only does something downstream if a Loop is listening for that name. Otherwise it is recorded on the contact's timeline.",
    ],
    body: {
      event: "swap_executed",
      contact: { walletAddress: "0x…" },
      payload: { pair: "ETH/USDC", amountUsd: 250 },
    },
  },
  {
    id: "events-batch",
    group: "Events",
    method: "POST",
    path: "/events/batch",
    scope: "write",
    summary: "Send up to 100 events in one call, each in the same shape.",
    body: {
      events: [{ event: "swap_executed", contact: { walletAddress: "0x…" } }],
    },
  },
  {
    id: "inapp-push",
    group: "Messages",
    method: "POST",
    path: "/inapp/push",
    scope: "write",
    summary: "Queue an in-app message for a wallet.",
    notes: [
      "Delivered at once if the wallet is connected through the SDK. Otherwise it waits and is picked up on the next connect.",
      "`deliveredNow: false` in the response means queued, not failed.",
    ],
    body: {
      walletAddress: "0x…",
      title: "Welcome",
      body: "You are all set.",
    },
  },
  {
    id: "messages-pending",
    group: "Messages",
    method: "GET",
    path: "/messages/pending",
    scope: "read",
    summary: "Read the in-app messages queued for a wallet.",
    notes: [
      "For backend consumers. The browser SDK receives pushes over a WebSocket and does not call this.",
    ],
    query: "wallet=0x…",
  },
  {
    id: "campaign-send",
    group: "Campaigns",
    method: "POST",
    path: "/campaigns/:id/send",
    scope: "write",
    summary: "Send a campaign prepared in the dashboard to its audience.",
    notes: [
      "This launches a real send, whichever key calls it: test keys are not checked here yet, so use a test workspace to try it.",
    ],
  },
  {
    id: "emails-send",
    group: "Transactional email",
    method: "POST",
    path: "/emails",
    scope: "send",
    summary:
      "Send one email: a receipt, an alert, a notice about the person's own account.",
    notes: [
      "`from` must be on a verified sending domain. `to` takes up to 50 addresses, or one wallet, ENS or SNS name: we send to the email its owner shared with you, and you never see it.",
      "Send by template with `template: { id, variables }` instead of subject and body.",
      "An `Idempotency-Key` header repeated within 24 hours returns the first result instead of sending twice. `scheduled_at` sends it up to 72 hours later.",
      "A test key runs every check and sends nothing.",
    ],
    body: {
      from: "Acme <receipts@acme.xyz>",
      to: "0x…",
      template: { id: "order-receipt", variables: { order_id: "A-1042" } },
    },
  },
  {
    id: "emails-batch",
    group: "Transactional email",
    method: "POST",
    path: "/emails/batch",
    scope: "send",
    summary: "Send up to 100 emails in one call, each in the same shape.",
    notes: ["Each email costs one token of the key's rate limit."],
    body: {
      emails: [{ from: "Acme <receipts@acme.xyz>", to: "0x…", subject: "…" }],
    },
  },
  {
    id: "emails-otp",
    group: "Transactional email",
    method: "POST",
    path: "/emails/otp",
    scope: "send",
    summary:
      "Send a one-time code in the layout Gmail shows a Copy code button for.",
    notes: [
      "`code` is 4 to 10 letters or digits. `purpose` is sign_in, sign_up, verify_email, reset_password or confirm_action.",
    ],
    body: {
      from: "Acme <auth@acme.xyz>",
      to: "ada@example.com",
      code: "794884",
      brand: "Acme",
      expires_in_minutes: 10,
      purpose: "sign_in",
    },
  },
  {
    id: "emails-list",
    group: "Transactional email",
    method: "GET",
    path: "/emails",
    scope: "any",
    summary: "List sent emails, newest first, with each one's status.",
    notes: [
      "Filter by status, environment (live or test), tag, wallet and created_after / created_before. A send_only key sees only the emails it sent.",
    ],
    query: "limit=20&status=delivered",
  },
  {
    id: "emails-get",
    group: "Transactional email",
    method: "GET",
    path: "/emails/:id",
    scope: "any",
    summary: "One email with each recipient's status and its event timeline.",
  },
  {
    id: "emails-reschedule",
    group: "Transactional email",
    method: "PATCH",
    path: "/emails/:id",
    scope: "send",
    summary: "Move a scheduled email to another time.",
    notes: [
      "`scheduled_at` is the only field. An email already released is a 409 EMAIL_NOT_SCHEDULED.",
    ],
    body: { scheduled_at: "2026-12-10T12:00:00Z" },
  },
  {
    id: "emails-cancel",
    group: "Transactional email",
    method: "POST",
    path: "/emails/:id/cancel",
    scope: "send",
    summary: "Cancel a scheduled email. Nothing is sent.",
  },
  {
    id: "email-templates",
    group: "Transactional email",
    method: "GET",
    path: "/emails/templates",
    scope: "any",
    summary:
      "List your templates. Write them in Transactional, send them by alias.",
    query: "limit=20",
  },
];
