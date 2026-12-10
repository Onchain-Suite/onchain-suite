import type { CSVColumn } from "@/audience/types/import-export";

/**
 * A target field and the header words that may name it. A header maps to the
 * target only when every one of its words is a target word or a harmless
 * qualifier, so "Email Address" is email but "email_disabled" is not.
 */
interface HeaderRule {
  target: string;
  words: readonly string[];
  qualifiers: readonly string[];
}

const HANDLE_QUALIFIERS = [
  "handle",
  "username",
  "user",
  "name",
  "id",
  "account",
  "profile",
  "url",
  "link",
] as const;

const HEADER_RULES: readonly HeaderRule[] = [
  {
    target: "email",
    words: ["email"],
    qualifiers: [
      "address",
      "addr",
      "subscriber",
      "user",
      "contact",
      "primary",
      "work",
      "personal",
    ],
  },
  {
    target: "name",
    words: ["name", "firstname", "lastname", "fullname", "displayname"],
    qualifiers: [
      "first",
      "last",
      "full",
      "display",
      "given",
      "family",
      "contact",
      "customer",
      "subscriber",
    ],
  },
  {
    target: "wallet",
    words: ["wallet", "walletaddress"],
    qualifiers: [
      "address",
      "addr",
      "public",
      "eth",
      "evm",
      "account",
      "primary",
      "main",
      "connected",
    ],
  },
  {
    target: "tags",
    words: ["tag", "tags"],
    qualifiers: ["contact", "subscriber", "user", "customer", "audience"],
  },
  {
    target: "status",
    words: ["status"],
    qualifiers: ["subscriber", "contact", "member", "user", "customer"],
  },
  {
    target: "chain",
    words: ["chain"],
    qualifiers: ["wallet", "network", "primary", "default", "preferred"],
  },
  { target: "x", words: ["x", "twitter"], qualifiers: HANDLE_QUALIFIERS },
  {
    target: "telegram",
    words: ["telegram", "tg"],
    qualifiers: HANDLE_QUALIFIERS,
  },
  { target: "discord", words: ["discord"], qualifiers: HANDLE_QUALIFIERS },
  {
    target: "farcaster",
    words: ["farcaster", "warpcast"],
    qualifiers: HANDLE_QUALIFIERS,
  },
];

// A bare "address" column is a wallet only when its values say so. These
// qualifiers may sit beside it; anything else ("IP", "Street", "Billing")
// means a different kind of address.
const ADDRESS_WALLET_QUALIFIERS = new Set([
  "wallet",
  "public",
  "eth",
  "ethereum",
  "evm",
  "account",
  "onchain",
  "crypto",
  "primary",
]);

// Never a wallet, whatever the samples look like.
const NON_WALLET_ADDRESS_WORDS = new Set([
  "ip",
  "street",
  "mailing",
  "physical",
  "billing",
  "shipping",
  "home",
  "postal",
]);

/** Lowercase words of a header ("IPAddress" -> ip, address; "E-mail" -> email). */
export const headerTokens = (header: string): string[] =>
  header
    .replace(/\be[-_\s]mail\b/gi, "email")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);

const EVM_ADDRESS = /^0x[0-9a-f]{40}$/i;
const ENS_NAME = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.eth$/i;
const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** 0x + 40 hex, an ENS name, or a base58 (Solana-style) address. */
export const looksLikeWallet = (value: string): boolean => {
  const v = value.trim();
  return EVM_ADDRESS.test(v) || ENS_NAME.test(v) || BASE58_ADDRESS.test(v);
};

const matchesRule = (tokens: string[], rule: HeaderRule): boolean =>
  tokens.some((t) => rule.words.includes(t)) &&
  tokens.every((t) => rule.words.includes(t) || rule.qualifiers.includes(t));

const isWalletAddressColumn = (tokens: string[], samples: string[]) =>
  tokens.includes("address") &&
  !tokens.some((t) => NON_WALLET_ADDRESS_WORDS.has(t)) &&
  tokens.every((t) => t === "address" || ADDRESS_WALLET_QUALIFIERS.has(t)) &&
  samples.length > 0 &&
  samples.every(looksLikeWallet);

/**
 * Best-guess target field for a CSV header, or "" to skip it. `samples` are
 * the column's first values; a bare "Address" column needs them to look like
 * wallets before it is mapped to wallet.
 */
export const autoMapHeader = (
  header: string,
  samples: string[] = []
): string => {
  const tokens = headerTokens(header);
  if (tokens.length === 0) return "";
  const rule = HEADER_RULES.find((r) => matchesRule(tokens, r));
  if (rule) return rule.target;
  if (isWalletAddressColumn(tokens, samples)) return "wallet";
  return "";
};

// Targets a contact holds once: a second column on them would fight the first.
const SINGLE_COLUMN_TARGETS = new Set(["email", "wallet"]);

/** Keeps the first column mapped to email / wallet and clears the rest. */
export const dedupeSingleTargets = (columns: CSVColumn[]): CSVColumn[] => {
  const seen = new Set<string>();
  return columns.map((col) => {
    if (!SINGLE_COLUMN_TARGETS.has(col.mappedTo)) return col;
    if (seen.has(col.mappedTo)) return { ...col, mappedTo: "" };
    seen.add(col.mappedTo);
    return col;
  });
};

/**
 * Clears the mapping of every column whose header the selected platform
 * preset covers (`presetHeaders` lowercased + trimmed), so the import sends
 * no explicit mapping for it and the backend preset applies. Returns the same
 * array when nothing changes.
 */
export const clearPresetMappedColumns = (
  columns: CSVColumn[],
  presetHeaders: ReadonlySet<string>
): CSVColumn[] => {
  if (presetHeaders.size === 0) return columns;
  let changed = false;
  const next = columns.map((col) => {
    if (!col.mappedTo) return col;
    if (!presetHeaders.has(col.header.trim().toLowerCase())) return col;
    changed = true;
    return { ...col, mappedTo: "" };
  });
  return changed ? next : columns;
};

const stripQuotes = (v: string) => v.trim().replace(/^"|"$/g, "");

/** Header row + up to three sample values per column, auto-mapped. */
export const parseCsvColumns = (text: string): CSVColumn[] => {
  const lines = text.trim().split("\n");
  const [headerLine] = lines;
  const headers = headerLine.split(",").map(stripQuotes);

  const columns = headers.map((header, index) => {
    const samples: string[] = [];
    for (let i = 1; i < Math.min(4, lines.length); i++) {
      const values = lines[i].split(",").map(stripQuotes);
      if (values[index]) samples.push(values[index]);
    }
    return {
      header,
      sample: samples,
      mappedTo: autoMapHeader(header, samples),
    };
  });
  return dedupeSingleTargets(columns);
};

/** `{ header: target }` for the import POST; custom columns become attributes. */
export const buildColumnMapping = (
  columns: CSVColumn[]
): Record<string, string> => {
  const mapping: Record<string, string> = {};
  for (const col of columns) {
    const target = col.mappedTo?.trim();
    if (!target) continue;
    if (target === "custom") {
      const key = col.header.trim().replace(/\s+/g, "_");
      mapping[col.header] = `attributes.${key}`;
      continue;
    }
    mapping[col.header] = target;
  }
  return mapping;
};
