import type { ContractIndexView } from "@/audience/contracts";
import type { ProjectSettingsAddressRow } from "@/settings";

/** One row of the Indexed contracts list: a tracked contract and its index. */
export interface IndexedContractRow {
  key: string;
  chain: string | undefined;
  address: string;
  label: string | null;
  /** The contract's event index, or null when only holders are tracked. */
  index: ContractIndexView | null;
}

const keyOf = (chain: string | undefined, address: string) =>
  `${(chain ?? "").toLowerCase()}:${address.toLowerCase()}`;

/**
 * Tracked contracts (project settings) joined to their event indexes. An
 * index whose contract is missing from settings still gets a row, so nothing
 * being indexed is hidden. Settings order first, then the extra indexes.
 */
export function mergeContractRows(
  contracts: ProjectSettingsAddressRow[],
  indexes: ContractIndexView[]
): IndexedContractRow[] {
  const byKey = new Map(indexes.map((i) => [keyOf(i.chain, i.address), i]));
  const byAddress = new Map<string, ContractIndexView[]>();
  for (const index of indexes) {
    const list = byAddress.get(index.address.toLowerCase()) ?? [];
    list.push(index);
    byAddress.set(index.address.toLowerCase(), list);
  }

  const used = new Set<string>();
  const rows: IndexedContractRow[] = contracts.map((c) => {
    const sameAddress = byAddress.get(c.address.toLowerCase()) ?? [];
    // A settings row may name the chain by an alias ("ethereum"); with one
    // index for the address, that is the one.
    const index =
      byKey.get(keyOf(c.chain, c.address)) ??
      (sameAddress.length === 1 ? sameAddress[0] : null);
    if (index) used.add(index.id);
    return {
      key: keyOf(c.chain, c.address),
      chain: c.chain,
      address: c.address,
      label: c.label ?? index?.label ?? index?.contractName ?? null,
      index,
    };
  });

  for (const index of indexes) {
    if (used.has(index.id)) continue;
    rows.push({
      key: keyOf(index.chain, index.address),
      chain: index.chain,
      address: index.address,
      label: index.label ?? index.contractName,
      index,
    });
  }
  return rows;
}
