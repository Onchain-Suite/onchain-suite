export interface ActivityRow {
  id: string;
  who: string | null;
  type: string;
  channel: string;
  when?: string;
}

/** Max events shown in the recent activity list. */
const ACTIVITY_LIMIT = 12;

export const shorten = (v: string) =>
  /^0x[a-fA-F0-9]{10,}$/.test(v) ? `${v.slice(0, 6)}…${v.slice(-4)}` : v;

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

/** Normalize a raw campaign event into a display row, best-effort across the
 *  fields the backend may use. */
export function normalizeEvent(
  raw: unknown,
  index: number
): ActivityRow | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  const contact =
    e.contact && typeof e.contact === "object"
      ? (e.contact as Record<string, unknown>)
      : undefined;
  const who =
    str(contact?.ens) ??
    str(contact?.walletAddress) ??
    str(contact?.email) ??
    str(e.ens) ??
    str(e.walletAddress) ??
    str(e.wallet) ??
    str(e.email) ??
    str(e.recipient) ??
    null;
  const type = (str(e.type) ?? str(e.event) ?? str(e.status) ?? "event")
    .toLowerCase()
    .replace(/^email\./, "");
  const channel =
    str(e.channel) ?? (str(e.type)?.startsWith("inapp") ? "In-app" : "Email");
  const when =
    str(e.createdAt) ?? str(e.at) ?? str(e.timestamp) ?? str(e.occurredAt);
  const id = str(e.id) ?? `${type}-${index}`;
  return { id, who: who ? shorten(who) : null, type, channel, when };
}

/** Newest-first display rows (the backend returns oldest-first). */
export function toActivityRows(events: unknown): ActivityRow[] {
  const list = Array.isArray(events) ? events : [];
  return list
    .map(normalizeEvent)
    .filter((x): x is ActivityRow => x !== null)
    .reverse()
    .slice(0, ACTIVITY_LIMIT);
}
