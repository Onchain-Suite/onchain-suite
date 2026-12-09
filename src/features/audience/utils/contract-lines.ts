/**
 * The bulk "paste many" mode of Add contract: one address per line,
 * optionally `address,chain`.
 */
const EVM_RE = /^0x[0-9a-fA-F]{40}$/;
const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

interface ParsedContract {
  address: string;
  chain: string;
}

export interface ParseContractLinesResult {
  rows: ParsedContract[];
  skipped: number;
}

/**
 * Parse a textarea of contract addresses - one per line, optionally
 * `address,chain` (or `address<TAB>chain`). Lines without a chain take the
 * selected default. Malformed addresses are counted, not silently dropped.
 */
export function parseContractLines(
  text: string,
  defaultChain: string
): ParseContractLinesResult {
  const rows: ParsedContract[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [addressRaw, chainRaw] = trimmed.split(/[,\t]/).map((s) => s.trim());
    const address = addressRaw ?? "";
    if (!EVM_RE.test(address) && !SOL_RE.test(address)) {
      skipped += 1;
      continue;
    }
    const chain = (chainRaw || defaultChain || "").trim();
    const key = `${chain.toLowerCase()}:${address.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ address, chain });
  }
  return { rows, skipped };
}
