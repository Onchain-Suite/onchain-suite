import type { AudienceImportExportFormat } from "@/audience/audience.service";

export interface ImportReadinessInput {
  hasFile: boolean;
  format: AudienceImportExportFormat | null;
  selectedListId: string;
  selectedChain: string;
  /** See `isChainRequired`. */
  chainRequired: boolean;
  /** Why the opt-in declaration is incomplete, or null when it is fine. */
  consentError: string | null;
  /** An import or estimate request is in flight. */
  busy: boolean;
}

/** Tooltip explaining the first thing blocking the Import button. */
export function importButtonTitle({
  selectedListId,
  selectedChain,
  chainRequired,
  consentError,
}: ImportReadinessInput): string | undefined {
  if (!selectedListId) return "Choose a list on the previous step first";
  if (chainRequired && !selectedChain)
    return "Choose the chain to enrich these wallets on";
  if (consentError) return "Say how these contacts opted in first";
  return undefined;
}

/**
 * Whether the Import button is disabled. Column mapping is optional: the
 * backend alias-matches headers (wallet, Wallet Address, address, Public Key,
 * ...) case- and punctuation-insensitively, so an unmapped CSV still imports.
 * Explicit mapping still wins for bespoke columns; it just no longer blocks.
 */
export function isImportDisabled(input: ImportReadinessInput): boolean {
  return (
    input.busy ||
    !input.hasFile ||
    !input.format ||
    // Backend requires a list for every import.
    !input.selectedListId ||
    // A chain only when the file actually carries wallets and no per-row Chain
    // column already answers it. Email-only imports have no chain to pick.
    (input.chainRequired && !input.selectedChain) ||
    // The backend refuses an import with no opt-in declaration.
    input.consentError !== null
  );
}

export interface ImportSummaryInput {
  format: AudienceImportExportFormat | null;
  mappedCount: number;
  presetLabel: string | null;
}

/** "Ready to import ..." line shown beside the Import button. */
export function importReadySummary({
  format,
  mappedCount,
  presetLabel,
}: ImportSummaryInput): string {
  if (format !== "csv") return "Ready to import";
  if (mappedCount > 0)
    return `Ready to import ${mappedCount} fields${
      presetLabel !== null ? ` (${presetLabel} preset fills the rest)` : ""
    }`;
  if (presetLabel !== null)
    return `Ready to import with the ${presetLabel} preset`;
  return "Ready to import - we'll match your columns automatically. Map any below to override.";
}

/** Import button label for the current request state. */
export function importButtonLabel(
  estimating: boolean,
  importing: boolean
): string {
  if (estimating) return "Checking…";
  if (importing) return "Importing...";
  return "Import Data";
}
