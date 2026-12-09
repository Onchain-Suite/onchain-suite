/*
 * Wire contract for chain triggers (`/emails/triggers`): send a published
 * template when an indexed contract emits an event for a wallet linked to a
 * contact. Draft T7 in migration/transactional-api-draft.md (2026-12-09), not
 * served yet: the Triggers tab probes the list route. Types only.
 */

export interface ChainTrigger {
  id: string;
  template_id: string;
  /**
   * `<chain>:<lowercased address>` of a contract in the project's indexed
   * contracts (project settings `contractAddresses`).
   */
  contract_id: string;
  contract_name: string;
  chain: string;
  /** The event name in the contract's indexed ABI, e.g. `Deposit`. */
  event: string;
  /** A decimal string; null sends for any amount. */
  min_amount: string | null;
  /** A token symbol; null sends for any token. */
  token: string | null;
  /** While false, matching events are not queued. */
  active: boolean;
  created_at: string;
}

/** `POST /emails/triggers`. */
export interface CreateTriggerInput {
  template_id: string;
  contract_id: string;
  event: string;
  min_amount?: string;
  token?: string;
}

/**
 * `POST /emails/triggers/:id/simulate`: acts the event out and writes the
 * emails with `environment: "test"`. Nothing is delivered.
 */
export interface SimulateTriggerInput {
  wallet: string;
  amount?: string;
  /** False leaves the email waiting for finality, so it can be cancelled. */
  final?: boolean;
}

export interface SimulateTriggerResult {
  ids: string[];
}
