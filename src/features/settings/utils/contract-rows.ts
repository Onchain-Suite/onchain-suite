import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";
import { percentToBps } from "@/settings/utils/project-value";

/** What the "Add contract" form holds. The fee rate stays typed percent text. */
export interface ContractDraft {
  chain: string;
  address: string;
  label: string;
  feeRate: string;
}

export const EMPTY_CONTRACT_DRAFT: ContractDraft = {
  chain: "",
  address: "",
  label: "",
  feeRate: "",
};

/** Names one contract row: the same address can be listed on two chains. */
export type ContractTarget = Pick<
  ProjectSettingsAddressRow,
  "chain" | "address"
>;

/** Names a contract row for a fee update. */
export interface ContractFeeTarget extends ContractTarget {
  feeBps: number | undefined;
}

/** The rows the list shows: those with an address. */
export function listedContracts(
  rows: ProjectSettingsAddressRow[] | undefined
): ProjectSettingsAddressRow[] {
  return (rows ?? []).filter((row) => row.address);
}

/** The rows an ABI lookup can run for: those with an address and a chain. */
export function lookupableContracts(
  rows: ProjectSettingsAddressRow[] | undefined
): ProjectSettingsAddressRow[] {
  return (rows ?? []).filter((row) => row.address && row.chain);
}

/** The page index that holds the last of `count` rows (0 when there are none). */
export function lastPageIndex(count: number, perPage: number): number {
  return Math.max(0, Math.ceil(count / perPage) - 1);
}

export type ContractDraftResult =
  | { ok: true; row: ProjectSettingsAddressRow }
  | { ok: false; error: string; field: "chain" | "address" | "feeRate" };

/**
 * Validate the add form in the order it is read (chain, address, fee rate) and
 * build the row to save. A blank label and a blank fee rate are left off the
 * row; a typed 0 fee rate is kept as 0 bps.
 */
export function validateContractDraft(
  draft: ContractDraft
): ContractDraftResult {
  const address = draft.address.trim();
  if (!draft.chain) {
    return { ok: false, error: "Select a chain", field: "chain" };
  }
  if (!address) {
    return { ok: false, error: "Enter a contract address", field: "address" };
  }
  const fee = percentToBps(draft.feeRate);
  if (!fee.ok) return { ok: false, error: fee.error, field: "feeRate" };
  return {
    ok: true,
    row: {
      chain: draft.chain,
      address,
      label: draft.label.trim() || undefined,
      ...(fee.feeBps !== undefined ? { feeBps: fee.feeBps } : {}),
    },
  };
}

/** Drop the row with this chain and address; the same address elsewhere stays. */
export function withoutContract(
  rows: ProjectSettingsAddressRow[],
  target: ContractTarget
): ProjectSettingsAddressRow[] {
  return rows.filter(
    (row) => row.address !== target.address || row.chain !== target.chain
  );
}

/** Set (or, when `feeBps` is undefined, clear) one row's fee rate. */
export function withFeeRate(
  rows: ProjectSettingsAddressRow[],
  target: ContractFeeTarget
): ProjectSettingsAddressRow[] {
  return rows.map((row) => {
    if (row.address !== target.address || row.chain !== target.chain) {
      return row;
    }
    const next = { ...row };
    if (target.feeBps === undefined) delete next.feeBps;
    else next.feeBps = target.feeBps;
    return next;
  });
}

interface InterfaceLookupResult {
  data?: { submitted: boolean; eventCount?: number } | undefined;
}

/**
 * Submitted ABIs by contract address, as the event count. `rows` are the
 * lookupable contracts, in the order the lookups ran; a lookup that has not
 * landed, failed, or found nothing submitted adds nothing.
 */
export function submittedInterfaces(
  rows: ProjectSettingsAddressRow[],
  results: ReadonlyArray<InterfaceLookupResult>
): Map<string, number> {
  const map = new Map<string, number>();
  rows.forEach((row, index) => {
    const data = results[index]?.data;
    if (data?.submitted) map.set(String(row.address), data.eventCount ?? 0);
  });
  return map;
}
