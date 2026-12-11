/*
 * Indexer stream endpoints: a per-workspace webhook URL for each provider,
 * with a secret token in the path, so tools that cannot send custom headers
 * (Alchemy Custom Webhooks, Moralis Streams) can still push to us. Types only
 * (CLAUDE.md Section 15.2). Contract agreed 2026-12-11, built in parallel;
 * until it is deployed the GET 404s and the dialog keeps the header route.
 * Session auth with `x-org-id`, OWNER/ADMIN only, `{ success, data }`.
 */

/** The stream providers we take deliveries from. */
export type IndexerProvider = "alchemy" | "quicknode" | "goldsky" | "moralis";

/**
 * `GET /organization/integrations/indexer/endpoints` answers a list of these;
 * `POST` (create, idempotent), `PUT .../:provider/signing-secret` and
 * `POST .../:provider/rotate` answer one.
 */
export interface IndexerStreamEndpoint {
  provider: IndexerProvider;
  /** Paste into the provider. Holds the secret token, so treat it as one:
   *  rotating it stops the old URL working at once. */
  url: string;
  /** A signing secret is stored and each delivery's signature is checked.
   *  The secret itself is never sent back. */
  hasSigningSecret: boolean;
  /** The provider signs its deliveries, so a signing secret can be saved. */
  signatureSupported: boolean;
  /** ISO time the URL was created. */
  createdAt: string;
  /** ISO time of the last accepted delivery, or null before the first. */
  lastDeliveryAt: string | null;
  /** Accepted deliveries since the URL was created. */
  deliveryCount: number;
}

/** `POST /organization/integrations/indexer/endpoints` body. */
export interface IndexerEndpointCreateBody {
  provider: IndexerProvider;
}

/** `PUT .../indexer/endpoints/:provider/signing-secret` body. `null` clears
 *  it, and deliveries are then accepted on the URL token alone. */
export interface IndexerSigningSecretBody {
  secret: string | null;
}

/** `DELETE .../indexer/endpoints/:provider` answer. */
export interface IndexerEndpointDeleted {
  deleted: true;
}
