import type {
  DeveloperKey,
  KeyScope,
  WebhookEndpoint,
  WebhookEndpointStats,
} from "../contracts";
import type { ApiEndpoint } from "../data/api-reference";
import { type HealthTone, webhookHealth } from "./developer";

/*
 * Pure rules behind the Webhooks and API boards: which nodes connect, how a
 * connector is drawn, and how a figure reads. No React, so tested directly.
 */

export interface Point {
  x: number;
  y: number;
}

/**
 * A horizontal S-curve from `a` (an output port) to `b` (an input port). The
 * control points pull half the gap sideways, so lines leave and arrive level
 * and never cross back over their own node.
 */
export function connectorPath(a: Point, b: Point): string {
  const dx = Math.max(24, Math.abs(b.x - a.x) / 2);
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M ${r(a.x)} ${r(a.y)} C ${r(a.x + dx)} ${r(a.y)}, ${r(b.x - dx)} ${r(b.y)}, ${r(b.x)} ${r(b.y)}`;
}

/** What a connector says about the flow it draws. */
export type EdgeTone = "success" | "warning" | "error" | "muted" | "primary";

export interface BoardEdge {
  id: string;
  /** `data-port` value of the output port. */
  from: string;
  /** `data-port` value of the input port. */
  to: string;
  tone: EdgeTone;
  /** Drawn dashed: configured, but nothing is flowing on it. */
  dashed: boolean;
}

export const topicPort = (topic: string) => `topic:${topic}`;
export const endpointPort = (id: string) => `endpoint:${id}`;
export const keyPort = (id: string) => `key:${id}`;
export const groupPort = (group: string) => `group:${group}`;
export const HUB_IN = "hub:in";
/** One subscription's connector id. */
export const webhookEdgeId = (topic: string, endpointId: string) =>
  `${topic}->${endpointId}`;
export const HUB_OUT = "hub:out";

const TONE_FOR_HEALTH: Record<HealthTone, EdgeTone> = {
  success: "success",
  warning: "warning",
  error: "error",
  neutral: "muted",
};

/**
 * One connector per (topic, endpoint) subscription, coloured by the
 * endpoint's health. A paused endpoint's lines are dashed: subscribed, but
 * nothing flows. Topics the catalog no longer offers are still drawn when an
 * endpoint holds them, so nothing it receives is hidden.
 */
export function webhookEdges(hooks: WebhookEndpoint[]): BoardEdge[] {
  const edges: BoardEdge[] = [];
  for (const hook of hooks) {
    const tone = TONE_FOR_HEALTH[webhookHealth(hook).tone];
    for (const topic of hook.events) {
      edges.push({
        id: webhookEdgeId(topic, hook.id),
        from: topicPort(topic),
        to: endpointPort(hook.id),
        tone,
        dashed: hook.status === "paused",
      });
    }
  }
  return edges;
}

/** How many endpoints hear each topic. */
export function subscriberCounts(
  hooks: WebhookEndpoint[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const hook of hooks) {
    for (const topic of hook.events) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  return counts;
}

/** The catalog, plus any topic an endpoint holds that the catalog lacks. */
export function boardTopics(
  catalog: string[],
  hooks: WebhookEndpoint[]
): string[] {
  const seen = new Set(catalog);
  const extra: string[] = [];
  for (const hook of hooks) {
    for (const topic of hook.events) {
      if (!seen.has(topic)) {
        seen.add(topic);
        extra.push(topic);
      }
    }
  }
  return [...catalog, ...extra];
}

/** Stats keyed by endpoint id. */
export function statsById(
  rows: WebhookEndpointStats[] | undefined
): Map<string, WebhookEndpointStats> {
  return new Map((rows ?? []).map((r) => [r.endpointId, r]));
}

/** Which endpoint scopes each key scope may call (see ApiEndpoint.scope). */
const REACH: Record<KeyScope, ReadonlySet<ApiEndpoint["scope"]>> = {
  read_write: new Set(["read", "write", "send", "any"]),
  read_only: new Set(["read", "any"]),
  send_only: new Set(["send", "any"]),
};

export const canCall = (scope: KeyScope, endpoint: ApiEndpoint): boolean =>
  REACH[scope].has(endpoint.scope);

/** One resource group on the API board. */
export interface ResourceGroup {
  group: string;
  endpoints: ApiEndpoint[];
  reads: number;
  writes: number;
}

/** The reference's groups, in catalog order, with read and write counts. */
export function resourceGroups(endpoints: ApiEndpoint[]): ResourceGroup[] {
  const byGroup = new Map<string, ResourceGroup>();
  for (const e of endpoints) {
    const g = byGroup.get(e.group) ?? {
      group: e.group,
      endpoints: [],
      reads: 0,
      writes: 0,
    };
    g.endpoints.push(e);
    if (e.method === "GET") g.reads += 1;
    else g.writes += 1;
    byGroup.set(e.group, g);
  }
  return [...byGroup.values()];
}

/** The groups a key's scope reaches at least one endpoint in. */
export function reachableGroups(
  scope: KeyScope,
  groups: ResourceGroup[]
): Set<string> {
  return new Set(
    groups
      .filter((g) => g.endpoints.some((e) => canCall(scope, e)))
      .map((g) => g.group)
  );
}

/** Within this many minutes, a key's last use reads as "live". */
export const RECENT_USE_MINUTES = 15;

/**
 * A key on the board: in use recently, used before, or never used. The
 * backend stamps `lastUsedAt` at most every five minutes, so "recent" means
 * within the last quarter hour, not this second.
 */
export function keyActivity(
  key: Pick<DeveloperKey, "lastUsedAt">,
  now = Date.now()
): "recent" | "idle" | "never" {
  if (!key.lastUsedAt) return "never";
  const at = Date.parse(key.lastUsedAt);
  if (!Number.isFinite(at)) return "idle";
  return now - at <= RECENT_USE_MINUTES * 60 * 1000 ? "recent" : "idle";
}

/** Key -> hub connectors, then hub -> every resource group. */
export function apiEdges(
  keys: DeveloperKey[],
  groups: ResourceGroup[],
  now = Date.now()
): BoardEdge[] {
  const edges: BoardEdge[] = keys.map((k) => {
    const activity = keyActivity(k, now);
    return {
      id: `${k.id}->hub`,
      from: keyPort(k.id),
      to: HUB_IN,
      tone:
        k.status === "expiring"
          ? "warning"
          : activity === "recent"
            ? "primary"
            : "muted",
      dashed: activity === "never",
    };
  });
  for (const g of groups) {
    edges.push({
      id: `hub->${g.group}`,
      from: HUB_OUT,
      to: groupPort(g.group),
      tone: "muted",
      dashed: false,
    });
  }
  return edges;
}
