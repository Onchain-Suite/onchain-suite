import type { ContactOption } from "@/campaigns/components/campaign-form/audience-selector";
import type { List, Segment } from "@/campaigns/types";
import { reachabilityGate } from "@/campaigns/utils/audience";

export interface SelectListRow {
  id: string;
  title: string;
  sub?: string;
  trailing?: string;
  count?: number;
  /** Not deliverable on the current channel: dimmed + non-selectable. */
  disabled?: boolean;
  /** Short reason shown in place of the count when disabled ("No wallets"). */
  disabledHint?: string;
}

interface DescribedSegment extends Segment {
  description?: string;
}

export const segmentRows = (
  segments: readonly Segment[],
  isWalletChannel: boolean
): SelectListRow[] =>
  segments.map((s) => ({
    id: s.id,
    title: s.name,
    sub:
      typeof (s as DescribedSegment).description === "string"
        ? (s as DescribedSegment).description
        : undefined,
    count: s.count,
    ...reachabilityGate(s.reachableVia, isWalletChannel),
  }));

/** Lists and tags share a shape; `count` is already channel-adjusted. */
export const listRows = (
  lists: readonly List[],
  isWalletChannel: boolean
): SelectListRow[] =>
  lists.map((l) => ({
    id: l.id,
    title: l.name,
    count: l.count,
    ...reachabilityGate(l.reachableVia, isWalletChannel),
  }));

/**
 * Everyone is listed; a contact the current channel can't reach is dimmed and
 * non-selectable with the reason. The trailing text is the identity the
 * current channel actually uses (wallet for in-app, email for direct).
 */
export const contactRows = (
  contacts: readonly ContactOption[],
  isWalletChannel: boolean
): SelectListRow[] =>
  contacts.map((c) => {
    const hasWallet = (c.walletAddress ?? "").length > 0;
    const reachable = isWalletChannel ? hasWallet : c.email.length > 0;
    return {
      id: c.id,
      title: c.name,
      trailing: isWalletChannel
        ? (c.walletShort ?? c.walletAddress ?? "")
        : c.email,
      ...(reachable
        ? {}
        : {
            disabled: true,
            disabledHint: isWalletChannel ? "No wallet" : "No email",
          }),
    };
  });

/** Case-insensitive client-side filter over title, sub and trailing text. */
export const filterRows = (
  rows: readonly SelectListRow[],
  query: string
): readonly SelectListRow[] => {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return rows;
  return rows.filter((r) =>
    [r.title, r.sub, r.trailing]
      .filter((v): v is string => typeof v === "string")
      .some((v) => v.toLowerCase().includes(q))
  );
};
