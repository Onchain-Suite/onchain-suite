import type { BuiltInDashboardId } from "../contracts";

/** The overview measures a default dashboard's gallery card reads. */
export interface GalleryOverview {
  messagesSent: { value: number };
  openRate: { value: number };
  activeWallets: { value: number };
  convertedOnchain: { value: number };
}

/** One headline figure on a gallery card, already formatted. */
export interface GalleryStat {
  value: string;
  label: string;
}

const count = (n: number) => n.toLocaleString("en-US");
const pct = (n: number) => `${Math.round(n * 10) / 10}%`;

/**
 * A built-in page's headline for the last 30 days, from `/dashboard/overview`,
 * as parts the card bolds. Empty when the overview is missing or the figure is
 * zero, so a card never claims "0 sent" before anything has been measured.
 */
export function headlineFor(
  id: BuiltInDashboardId,
  o: GalleryOverview | undefined
): GalleryStat[] {
  if (!o) return [];
  const sent = o.messagesSent.value
    ? { value: count(o.messagesSent.value), label: "sent" }
    : null;
  const opened = o.openRate.value
    ? { value: pct(o.openRate.value), label: "opened" }
    : null;
  const active = o.activeWallets.value
    ? { value: count(o.activeWallets.value), label: "active wallets" }
    : null;
  const converted = o.convertedOnchain.value
    ? { value: count(o.convertedOnchain.value), label: "converted on chain" }
    : null;
  const parts: Record<BuiltInDashboardId, Array<GalleryStat | null>> = {
    overview: sent ? [sent, opened] : [],
    engagement: [opened],
    conversions: [converted],
    retention: [active, converted],
  };
  return parts[id].filter((p): p is GalleryStat => !!p);
}

/** "3 charts", "No charts yet". */
export const chartsLabel = (n: number) =>
  n === 0 ? "No charts yet" : `${n} chart${n === 1 ? "" : "s"}`;

/** The "Made" date on a dashboard card ("Dec 6, 2026"); null when unknown. */
export function madeOn(createdAt: string | null): string | null {
  return createdAt
    ? new Date(createdAt).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;
}
