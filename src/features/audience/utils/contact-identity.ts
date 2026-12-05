import { toTitleCase } from "@/audience/utils/text";

export type NormalizedTag = string;

export function normalizeTags(input: unknown): NormalizedTag[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((t) => {
      if (typeof t === "string") return t;
      if (t && typeof t === "object") {
        const obj = t as Record<string, unknown>;
        const candidate = obj.name ?? obj.label ?? obj.value ?? obj.id ?? "";
        return typeof candidate === "string" ? candidate : String(candidate);
      }
      return "";
    })
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/**
 * Wallet-only contacts are stored with a synthetic placeholder email on the
 * internal `.onchainsuite.local` domain (`…@wallet.onchainsuite.local` for
 * wallet-only rows, `zk_…@contact.onchainsuite.local` for ZK-linked ones).
 * `.local` is a reserved TLD that can never be a real public address, so we
 * treat ANY `*.onchainsuite.local` email as synthetic - "no visible email
 * channel" - rather than leaking the raw hash into the UI.
 */
export function isSyntheticWalletEmail(email: unknown): boolean {
  return (
    typeof email === "string" &&
    email.trim().toLowerCase().endsWith(".onchainsuite.local")
  );
}

export function shortenWallet(input: unknown): string {
  if (typeof input !== "string") return "";
  const s = input.trim();
  if (s.length === 0) return "";
  // Middle-truncate real wallet addresses - EVM (0x…) AND Solana (base58, 32–44
  // chars). Solana ids are not 0x-prefixed, so the old 0x-only guard left them
  // displayed in full. Short or non-address strings are returned unchanged.
  const isEvm = s.startsWith("0x") && s.length >= 10;
  const isSolana = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
  if ((!isEvm && !isSolana) || s.length <= 18) return s;
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

export interface ExtractWalletFieldsResult {
  walletFull: string;
  wallet: string;
}

export function extractWalletFields(input: unknown): ExtractWalletFieldsResult {
  if (!input || typeof input !== "object") {
    return { walletFull: "", wallet: "" };
  }
  const obj = input as Record<string, unknown>;
  const candidates: unknown[] = [
    obj.wallet,
    obj.walletAddress,
    obj.wallet_address,
    obj.address,
  ];
  const nestedCandidates = [obj.wallet, obj.walletAddress].flatMap((v) => {
    if (!v || typeof v !== "object") return [];
    const nested = v as Record<string, unknown>;
    return [nested.address, nested.walletAddress, nested.wallet];
  });
  const arrayCandidates = [
    obj.wallets,
    obj.addresses,
    obj.walletAddresses,
  ].flatMap((v) => {
    if (!Array.isArray(v)) return [];
    return v.flatMap((item) => {
      if (typeof item === "string") return [item];
      if (!item || typeof item !== "object") return [];
      const nested = item as Record<string, unknown>;
      return [
        nested.address,
        nested.walletAddress,
        nested.wallet_address,
        nested.wallet,
      ];
    });
  });

  const all = [...candidates, ...nestedCandidates, ...arrayCandidates];

  const walletFull = (
    all.find(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    ) ?? ""
  ).trim();
  return { walletFull, wallet: shortenWallet(walletFull) };
}

export interface DeriveDisplayNameParams {
  name?: unknown;
  fullName?: unknown;
  email?: unknown;
  wallet?: unknown;
  walletAddress?: unknown;
}

export function deriveDisplayName(input: DeriveDisplayNameParams): string {
  const name =
    typeof input.name === "string" && input.name.trim().length > 0
      ? input.name.trim()
      : typeof input.fullName === "string" && input.fullName.trim().length > 0
        ? input.fullName.trim()
        : "";
  if (name.length > 0) return name;

  if (typeof input.email === "string" && input.email.includes("@")) {
    const local = input.email.split("@")[0] ?? "";
    const cleaned = local.replace(/\+/g, " ").trim();
    const next = cleaned.length > 0 ? toTitleCase(cleaned) : "";
    if (next.length > 0) return next;
  }

  const wallet =
    typeof input.wallet === "string"
      ? input.wallet
      : typeof input.walletAddress === "string"
        ? input.walletAddress
        : "";
  const short = shortenWallet(wallet);
  if (short.length > 0) return short;

  return "Unnamed profile";
}
