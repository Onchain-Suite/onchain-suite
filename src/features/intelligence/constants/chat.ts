import {
  Layers01Icon,
  Link01Icon,
  MailOpen01Icon,
  Megaphone01Icon,
} from "@hugeicons/core-free-icons";

import type { StarterChip } from "../types/query";

/** Starter prompts shown on an empty chat. */
export const CHAT_STARTER_CHIPS: StarterChip[] = [
  {
    title: "Top holders by token",
    kind: "on-chain",
    icon: Link01Icon,
    prompt: "Show me the top 10 holders for this token contract.",
  },
  {
    title: "Wallet balances across chains",
    kind: "on-chain",
    icon: Layers01Icon,
    prompt: "Compare this wallet's balances across EVM and Solana.",
  },
  {
    title: "Wallets that opened but never clicked",
    kind: "off-chain",
    icon: MailOpen01Icon,
    prompt: "Which wallets opened our last email but never clicked?",
  },
  {
    title: "Best-converting campaign by segment",
    kind: "off-chain",
    icon: Megaphone01Icon,
    prompt: "Which campaign converted best, broken down by segment?",
  },
];

/**
 * Column-name candidates, in priority order, for each role a structured answer
 * renders. Exact matches win over substring matches (see `findPreferredColumn`).
 */
export const STRUCTURED_COLUMN_CANDIDATES = {
  holder: [
    "holder",
    "wallet_address",
    "wallet",
    "address",
    "owner",
    "name",
    "label",
  ],
  amount: ["balance", "amount", "quantity", "tokens", "value"],
  share: ["share", "percent", "percentage", "ownership", "pct"],
  asset: ["symbol", "asset", "token", "currency", "name"],
  usdValue: ["value_usd", "usd_value", "quote", "value", "price_usd"],
  chain: ["chain", "network"],
  hash: ["tx_hash", "transaction_hash", "hash", "signature"],
  from: ["from_address", "from", "sender"],
  to: ["to_address", "to", "recipient"],
  time: ["block_signed_at", "timestamp", "time", "date"],
  transactionValue: ["value_usd", "usd_value", "amount", "value"],
  transactionType: ["method", "action", "type", "event"],
  baseFee: ["base_fee", "base_fee_gwei", "basefee", "basefee_gwei"],
  standardFee: ["standard", "average", "propose", "proposed"],
  fastFee: ["fast", "rapid", "instant", "priority"],
  slowFee: ["slow", "safe_low", "safelow", "low"],
} as const;
