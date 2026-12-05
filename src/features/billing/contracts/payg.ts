/** GET /billing/payg/wallet/{orgId} - prepaid usage wallet (micro-USD ledger). */
export interface PaygWallet {
  /** Null when the backend sent no usable balance: render unknown, never $0. */
  balanceUsd: number | null;
  rates?: Record<string, number | string>;
  /** Lifetime spend grouped by meter (email, AI, enrichment, imports, …). */
  spendByMeter?: PaygMeterSpend[];
  ledger?: PaygLedgerEntry[];
  [key: string]: unknown;
}

export interface PaygMeterSpend {
  meter: string;
  spentUsd: number;
  quantity: number;
}

export interface PaygLedgerEntry {
  id?: string;
  /** Signed micro-USD (÷1e6 = USD); negative = debit, positive = top-up/grant. */
  deltaMicroUsd?: number;
  /** 'topup' | 'grant' | 'debit' | 'adjustment'. */
  kind?: string;
  /**
   * Which meter a debit charged (aiCredits, messages, goldrushCredits, …).
   * `goldrushCredits` is the on-chain meter, shown as "Onchain credits".
   */
  meter?: string | null;
  /** Units billed on a debit. */
  quantity?: number | null;
  reference?: string | null;
  createdAt?: string;
  [key: string]: unknown;
}
