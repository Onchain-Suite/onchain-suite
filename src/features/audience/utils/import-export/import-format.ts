import type { AudienceImportExportFormat } from "@/audience/audience.service";
import type { ImportQueryParams } from "@/audience/types/import-export";

/** Upload format from the file name, or undefined when unsupported. */
export const detectImportFormat = (
  fileName: string
): AudienceImportExportFormat | undefined => {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".json")) return "json";
  return undefined;
};

export interface ImportQueryInput {
  listId: string;
  chain: string;
  tags: string[];
}

/** Query params shared by the real import and the upgrade-checkout import. */
export const buildImportQuery = ({
  listId,
  chain,
  tags,
}: ImportQueryInput): ImportQueryParams => ({
  mode: "upsert",
  onConflict: "update",
  // 'auto' identifies each row by email when present, else by wallet, so a
  // CSV can mix email-only, wallet-only and email+wallet rows. Previously
  // hardcoded "email", which failed the whole import with "Missing email"
  // on the first wallet-only row.
  dedupeKey: "auto",
  maxErrors: 10000,
  // Backend-required: every import lands in a list. Tags (optional) ride
  // as a comma-separated list on top of the list's own tags.
  listId,
  // Chain to enrich every wallet on (a per-row Chain column overrides it
  // server-side). Sent as a query param; the backend normalizes it.
  defaultChain: chain,
  ...(tags.length > 0 ? { tags: tags.join(",") } : {}),
});

/** Comma-separated tag input to a clean list (max 25). */
export const parseImportTags = (raw: string): string[] =>
  raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 25);
