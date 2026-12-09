/* Chain trigger helpers (draft T7). Pure. */

import type { ChainTrigger } from "../contracts";

export interface IndexedContract {
  chain?: string;
  address: string;
  label?: string;
}

/** The id a trigger names its contract by: `<chain>:<lowercased address>`. */
export const contractId = (c: IndexedContract): string =>
  `${c.chain ?? "unknown"}:${c.address.toLowerCase()}`;

/** "Vault on base", or the short address when it has no label. */
export const contractName = (c: IndexedContract): string => {
  const label = c.label?.trim() ?? "";
  const name =
    label.length > 0
      ? label
      : `${c.address.slice(0, 6)}…${c.address.slice(-4)}`;
  return c.chain ? `${name} on ${c.chain}` : name;
};

/** "Deposit of 100 USDC or more", "Deposit, any amount". */
export function triggerCondition(
  t: Pick<ChainTrigger, "event" | "min_amount" | "token">
) {
  if (t.min_amount) {
    return `${t.event} of ${t.min_amount}${t.token ? ` ${t.token}` : ""} or more`;
  }
  return t.token
    ? `${t.event} in ${t.token}, any amount`
    : `${t.event}, any amount`;
}

const EVM = /^0x[0-9a-fA-F]{40}$/;
const SOLANA = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** A wallet the simulator can act as: an EVM or Solana address. */
export const isWallet = (v: string): boolean =>
  EVM.test(v.trim()) || SOLANA.test(v.trim());

/** A positive decimal, as the backend takes amounts (strings, no float). */
export const isAmount = (v: string): boolean =>
  /^(?:\d+)(?:\.\d+)?$/.test(v.trim()) && Number(v) > 0;
