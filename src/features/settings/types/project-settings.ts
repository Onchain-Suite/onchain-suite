import type { RevenueEventSetting } from "@/settings/utils/project-value";

export interface ProjectSettingsAddressRow {
  chain?: string;
  address: string;
  label?: string;
  icon?: string | null;
  /**
   * Contracts only: basis points (0-10000) of USD a wallet sends to this
   * contract that the project keeps. Mint = 10000, 0.3% pool = 30. Absent
   * means "not set", which is not the same as 0 (backend 2026-11-20).
   */
  feeBps?: number;
}

/**
 * An Alchemy-supported chain from
 * `GET /organization/project-settings/supported-chains`. The settings chain
 * pickers must be rendered from this (single source of truth) and store the
 * `slug`, so `PUT /organization/project-settings` never returns
 * `UNSUPPORTED_CHAINS`.
 */
export interface SupportedChain {
  slug: string;
  label: string;
  family: string;
  testnet: boolean;
  foundational?: boolean;
  streaming?: boolean;
  streamingChainName?: string | null;
  aliases?: string[];
}

export interface ProjectSettingsFormData {
  name: string;
  email: string;
  phone: string;
  taxId: string;
  address: string;
  timezone: string;
  tokenTicker: string;
  primaryChains: string[];
  contractAddresses: ProjectSettingsAddressRow[];
  treasuryWallets: ProjectSettingsAddressRow[];
  teamWallets: ProjectSettingsAddressRow[];
  /**
   * Custom events whose payload carries revenue in USD. Optional so a form
   * that never loaded it cannot clear it: the save payload only includes it
   * when it is an array (sending `[]` clears the list server-side).
   */
  revenueEvents?: RevenueEventSetting[];
  /** Reveal (decrypt) contact emails in the dashboard. UI visibility only.
   *  Shown by default; turning the toggle off persists `false` to opt out.
   *  Optional so the big settings form needn't set it; the dedicated toggle
   *  (and a merged partial PUT) owns it. */
  revealContactEmails?: boolean;
}
