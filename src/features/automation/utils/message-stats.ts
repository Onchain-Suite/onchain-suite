import { isJsonObject } from "@/lib/utils";

/*
 * "Messages in this flow": the flow's send steps in order, each joined to its
 * counts from `GET /automations/:id/stats/messages` by node id
 * (onchain-backend automations/API.md, "Journey report"). The v2.5 fields
 * (`clicks`, `goalConversions`, `opensReliable`, `opensNote`, `opens`) are
 * read when present and null otherwise, so an older backend shows the plain
 * counts it always did.
 */

/** The builder node fields the table reads. */
export interface MessageNodeLike {
  id: string;
  type?: string;
  data?: unknown;
}

/** Apple Mail and image proxies open mail by themselves: a range, not a count. */
export interface OpensEstimate {
  low: number;
  high: number;
}

export interface MessageCounts {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  /** Human clicks (v2.5 `clicks`, scanners taken out); null on an older backend. */
  clicks: number | null;
  /**
   * Goal conversions credited to this message: the last message a contact
   * got before reaching the goal. Null on an older backend.
   */
  goalConversions: number | null;
  /** The backend says opens are not to be trusted (it always does from v2.5). */
  opensUnreliable: boolean;
  /** Why, in the backend's words, minus sentences written for API readers. */
  opensNote: string | null;
  /** `opens.humanEstimateLow`-`humanEstimateHigh`, when served. */
  opensEstimate: OpensEstimate | null;
  /**
   * False when the backend does not track delivered / opened / clicked for
   * this step, so its zeroes mean "unknown" and the table shows "-".
   */
  engagementAvailable: boolean;
}

export interface MessageRow {
  id: string;
  title: string;
  channel: "Email" | "Campaign" | "In-app push";
  counts: MessageCounts | null;
}

const SEND_TYPES = new Set([
  "send_email",
  "email",
  "send_inapp",
  "inapp",
  "dispatch_campaign",
]);

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const s = (v: unknown) => (typeof v === "string" ? v : "");
const nOrNull = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/**
 * `GET /automations/:id/stats/messages` in any of the shapes it has had: a bare
 * array (engagement always tracked), `{ messages }` (an older backend that
 * tracked email only), or `{ messages, engagementAvailable }`.
 */
export const readMessageStatsPayload = (
  payload: unknown
): {
  messages: Record<string, unknown>[];
  /** The response-level flag; null when the backend did not send one. */
  engagementAvailable: boolean | null;
} => {
  if (Array.isArray(payload)) {
    return {
      messages: payload.filter(isJsonObject),
      engagementAvailable: true,
    };
  }
  if (!isJsonObject(payload))
    return { messages: [], engagementAvailable: null };
  return {
    messages: Array.isArray(payload.messages)
      ? payload.messages.filter(isJsonObject)
      : [],
    engagementAvailable:
      typeof payload.engagementAvailable === "boolean"
        ? payload.engagementAvailable
        : null,
  };
};

/**
 * Whether a step's engagement numbers mean anything. A per-message flag wins,
 * then the response-level one; a null engagement field reads as unknown. With
 * no flag at all (older backend, email-only tracking) in-app zeroes are
 * unknown, not "nobody engaged".
 */
const readEngagementAvailable = (
  m: Record<string, unknown>,
  channel: MessageRow["channel"],
  responseFlag: boolean | null
): boolean => {
  if (typeof m.engagementAvailable === "boolean") return m.engagementAvailable;
  if (m.delivered === null || m.opened === null || m.clicked === null) {
    return false;
  }
  if (responseFlag !== null) return responseFlag;
  return channel !== "In-app push";
};

const channelOf = (type: string | undefined): MessageRow["channel"] =>
  type === "send_email" || type === "email"
    ? "Email"
    : type === "dispatch_campaign"
      ? "Campaign"
      : "In-app push";

/**
 * The backend's opens note, minus any sentence written for API readers
 * (one that names a response field such as `opens.humanEstimateLow`).
 */
export const readableOpensNote = (note: unknown): string | null => {
  const text = s(note).trim();
  if (!text) return null;
  const kept = text
    .split(/(?<=\.)\s+/)
    .filter((sentence) => !/\b[a-z]+\.[a-z][A-Za-z]+/.test(sentence));
  return kept.length > 0 ? kept.join(" ") : null;
};

const readOpensEstimate = (raw: unknown): OpensEstimate | null => {
  if (!isJsonObject(raw)) return null;
  const low = nOrNull(raw.humanEstimateLow);
  const high = nOrNull(raw.humanEstimateHigh);
  return low === null || high === null ? null : { low, high };
};

/** The flow's send steps in order, each joined to its counts by node id. */
export function buildMessageRows(
  nodes: readonly MessageNodeLike[],
  payload: unknown
): MessageRow[] {
  const channelById = new Map(nodes.map((node) => [node.id, node.type]));
  const counts = new Map<string, MessageCounts>();
  const { messages, engagementAvailable } = readMessageStatsPayload(payload);
  for (const m of messages) {
    const nodeId = s(m.nodeId);
    if (!nodeId) continue;
    counts.set(nodeId, {
      sent: n(m.sent),
      delivered: n(m.delivered),
      // In-app steps report `viewed`; it is the same count as `opened`.
      opened: n(m.opened ?? m.viewed),
      clicked: n(m.clicked),
      clicks: nOrNull(m.clicks),
      goalConversions: nOrNull(m.goalConversions),
      opensUnreliable: m.opensReliable === false,
      opensNote: readableOpensNote(m.opensNote),
      opensEstimate: readOpensEstimate(m.opens),
      engagementAvailable: readEngagementAvailable(
        m,
        channelOf(channelById.get(nodeId)),
        engagementAvailable
      ),
    });
  }
  return nodes
    .filter(
      (node) => typeof node.type === "string" && SEND_TYPES.has(node.type)
    )
    .map((node) => {
      const data = isJsonObject(node.data) ? node.data : {};
      const channel = channelOf(node.type);
      const title =
        s(data.subject) || s(data.title) || s(data.label) || channel;
      return {
        id: node.id,
        title,
        channel,
        counts: counts.get(node.id) ?? null,
      };
    });
}

/** The opens note to show: the first one the backend sent, if any. */
export const opensNoteOf = (rows: readonly MessageRow[]): string | null =>
  rows.find((r) => r.counts?.opensNote)?.counts?.opensNote ?? null;

/** Clicks to show: human clicks when served, else the raw count. */
export const clicksOf = (c: MessageCounts): number => c.clicks ?? c.clicked;
