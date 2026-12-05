import type {
  AllowanceRow,
  PaymentMethodOption,
  PlanLine,
} from "../types/plan-picker";

// Stripe-only (2026-11): crypto (Blockradar) checkout is hidden. This mirrors
// the backend `BILLING_CRYPTO_ENABLED` flag - flip both back to true to restore
// the crypto rail. With it off, the "Pay with" toggle is hidden and checkout
// always runs on card.
export const CRYPTO_CHECKOUT_ENABLED: boolean = false;

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  { key: "card", label: "Card" },
  { key: "crypto", label: "Crypto (USDC)" },
];

/**
 * Fixed per-tier allowances (SSOT docs/pricing.md §4). Suite allowances do NOT
 * move with the slider - only the price and the resolved tier do - so this is
 * what a customer "gets" at whichever band the contact slider lands in.
 */
// Contacts is what the slider sizes (shown in the header), so it is not repeated
// here; these are the FIXED allowances the tier carries at any size.
export const TIER_ALLOWANCES: Record<string, AllowanceRow[]> = {
  launch: [
    ["Emails / mo", "50,000"],
    ["In-app push / mo", "25,000"],
    ["Onchain credits", "1,000"],
    ["AI credits", "500"],
    ["ONS+ verifications", "250"],
    ["Team seats", "3"],
  ],
  growth: [
    ["Emails / mo", "250,000"],
    ["In-app push / mo", "250,000"],
    ["Onchain credits", "10,000"],
    ["AI credits", "8,000"],
    ["ONS+ verifications", "2,500"],
    ["Dedicated IP", "1"],
    ["Team seats", "5"],
  ],
  pro: [
    ["Emails / mo", "750,000"],
    ["In-app push / mo", "1,000,000"],
    ["Onchain credits", "25,000"],
    ["AI credits", "16,000"],
    ["ONS+ verifications", "7,500"],
    ["Dedicated IP", "1"],
    ["Team seats", "7"],
  ],
};
export const SEND_INCLUDED: AllowanceRow[] = [
  ["Line", "Email only"],
  ["List protection", "ONS+ at upload"],
  ["Team seats", "2"],
];
export const PAYG_INCLUDED: AllowanceRow[] = [
  ["Contacts", "1,000"],
  ["Automations", "3 max"],
  ["Team seats", "2"],
  ["Metered at", "list price"],
];

export const SUITE_MIN = 0;
export const SUITE_MAX = 150_000;
// Send slider ceiling. Past this, the Subscribers input takes a custom number
// and the quote prices it at the same linear rate - Send has no tier cliff, so
// a bigger list is just a bigger number.
export const SEND_MAX = 500_000;
// Upper bound for a typed custom subscriber count above the slider ceiling.
export const SEND_INPUT_MAX = 5_000_000;
export const SEND_SLIDER_STEP = 1000;
export const SUITE_SLIDER_STEP = 500;

export const LINES: PlanLine[] = [
  { id: "suite", name: "Suite", sub: "Wallet + email" },
  { id: "send", name: "Send", sub: "Email only" },
  { id: "payg", name: "Pay as you go", sub: "$0 + usage" },
];

/**
 * Capabilities on EVERY Suite tier including PAYG (SSOT docs/pricing.md §4: "no
 * capability is gated inside Suite"). Tiers differ only on allowance depth,
 * seats and the dedicated IP - so Forms ships on every tier, not just Growth.
 */
export const CORE_CAPABILITIES = [
  "Campaigns (direct + in-app)",
  "Automations",
  "Audience & segments",
  "Forms",
  "Intelligence",
  "ONS+ list protection",
];
