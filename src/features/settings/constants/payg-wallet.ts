/**
 * Humanized meter keys, the cost categories a client actually spends on: email
 * sends, AI actions, wallet enrichment/on-chain reads, and the verification run
 * at import time. Ledger rows still name the on-chain meter `goldrushCredits`
 * (after the data provider); customers see it as "Onchain credits", whichever
 * key a row carries.
 */
export const METER_LABELS: Record<string, string> = {
  messages: "Email",
  aiCredits: "AI credits",
  onchainCredits: "Onchain credits",
  goldrushCredits: "Onchain credits",
  ons_plus: "Import verification",
  in_app_push: "In-app push",
};

/** The range, in USD, the top-up handler accepts. */
export const TOP_UP_MIN_USD = 10;
export const TOP_UP_MAX_USD = 1000;
/** What the top-up dialog opens with when no shortfall was passed. */
export const TOP_UP_DEFAULT_AMOUNT = "25";
/** Ledger entries shown under "Recent activity". */
export const RECENT_LEDGER_LIMIT = 5;
/** Balance (USD) under which the wallet reads as low. */
export const LOW_BALANCE_USD = 1;
/** The panel surface shared by every state of the wallet card. */
export const PAYG_PANEL_CLASS =
  "rounded-2xl border border-border/60 bg-background/60 p-4";
