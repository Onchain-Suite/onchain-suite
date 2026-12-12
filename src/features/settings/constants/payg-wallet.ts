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
/** Said when the amount is blank, unreadable or outside the range. */
export const TOP_UP_AMOUNT_ERROR = "Enter an amount between $10 and $1,000";
/** Said when a top-up is started with no workspace selected. */
export const TOP_UP_NO_ORG_ERROR =
  "Select a workspace to top up its usage wallet.";
/** What the top-up dialog opens with when no shortfall was passed. */
export const TOP_UP_DEFAULT_AMOUNT = "25";
/** Ledger entries shown under "Recent activity". */
export const RECENT_LEDGER_LIMIT = 5;
/** Balance (USD) under which the wallet reads as low. */
export const LOW_BALANCE_USD = 1;
/** What the wallet is for on a pay-as-you-go plan. */
export const PAYG_PLAN_COPY =
  "Your plan is usage-based - sends, on-chain reads, and AI are metered from this balance ($1/1k messages · $10/10k on-chain · $6/1k AI).";
/** What the wallet is for on a subscription plan. */
export const SUBSCRIPTION_PLAN_COPY =
  "When your monthly plan allowance runs out, usage continues from this wallet at pay-as-you-go rates instead of stopping.";
/** The panel surface shared by every state of the wallet card. */
export const PAYG_PANEL_CLASS =
  "rounded-2xl border border-border/60 bg-background/60 p-4";
