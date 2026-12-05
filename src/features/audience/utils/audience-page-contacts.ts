import type { AudienceProfile } from "../audience.service";
import type { EmailRecipient } from "../components/compose-email-dialog";
import type { ContactRow } from "./contact-row";

/** `GET /audience/profiles` answers a bare array or an `{ items | data, meta }` envelope. */
interface ProfilesEnvelope {
  items?: AudienceProfile[];
  data?: AudienceProfile[];
  meta?: unknown;
}

export interface ProfilesPage {
  items: AudienceProfile[];
  meta: Record<string, unknown> | null;
}

export function normalizeProfilesPage(
  res: AudienceProfile[] | ProfilesEnvelope
): ProfilesPage {
  if (Array.isArray(res)) return { items: res, meta: null };
  const meta =
    res.meta && typeof res.meta === "object"
      ? (res.meta as Record<string, unknown>)
      : null;
  return { items: res.items ?? res.data ?? [], meta };
}

/** Selected rows that have an email, shaped for the compose dialog. */
export function buildEmailRecipients(
  rows: ContactRow[],
  selectedIds: readonly string[]
): EmailRecipient[] {
  const selected = new Set(selectedIds);
  return rows
    .filter((r) => selected.has(r.id) && r.email)
    .map((r) => ({ id: r.id, name: r.displayName, email: r.email as string }));
}

/**
 * Wallet addresses of the selected rows, the input to targeted, per-chain
 * enrichment (deduped so the count matches what the backend enqueues).
 */
export function selectedWalletAddresses(
  rows: ContactRow[],
  selectedIds: readonly string[]
): string[] {
  const selected = new Set(selectedIds);
  return Array.from(
    new Set(
      rows
        .filter((r) => selected.has(r.id) && r.walletFull)
        .map((r) => r.walletFull as string)
    )
  );
}
