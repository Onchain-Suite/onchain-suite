import { describe, expect, it } from "vitest";

import type { DeveloperKey, WebhookEndpoint } from "../contracts";
import type { ApiEndpoint } from "../data/api-reference";
import {
  apiEdges,
  boardTopics,
  connectorPath,
  keyActivity,
  reachableGroups,
  resourceGroups,
  subscriberCounts,
  webhookEdges,
} from "./board";
import {
  formatLatency,
  formatRate,
  prettyJson,
  splitUrl,
} from "./board-format";

const hook = (over: Partial<WebhookEndpoint>): WebhookEndpoint => ({
  id: "wh_1",
  url: "https://api.one.xyz/hooks",
  events: ["contact.created"],
  status: "active",
  secretHint: null,
  lastDeliveryAt: "2026-12-09T10:00:00Z",
  lastDeliveryStatus: 200,
  failureCount: 0,
  createdAt: null,
  ...over,
});

const key = (over: Partial<DeveloperKey>): DeveloperKey => ({
  id: "k1",
  name: "Server",
  prefix: "sk_live_ab",
  environment: "live",
  scope: "read_write",
  status: "active",
  lastUsedAt: null,
  revokedAt: null,
  createdAt: null,
  ...over,
});

const endpoint = (over: Partial<ApiEndpoint>): ApiEndpoint => ({
  id: "e",
  group: "Contacts",
  method: "GET",
  path: "/contacts",
  scope: "read",
  summary: "",
  ...over,
});

describe("connectorPath", () => {
  it("leaves and arrives level, curving through the gap", () => {
    expect(connectorPath({ x: 0, y: 10 }, { x: 200, y: 50 })).toBe(
      "M 0 10 C 100 10, 100 50, 200 50"
    );
  });

  it("keeps a minimum pull when the ports are close", () => {
    expect(connectorPath({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(
      "M 0 0 C 24 0, -14 0, 10 0"
    );
  });
});

describe("webhook board", () => {
  it("draws one line per subscription, coloured by health, dashed when paused", () => {
    const edges = webhookEdges([
      hook({ events: ["a", "b"] }),
      hook({ id: "wh_2", events: ["a"], status: "paused" }),
      hook({ id: "wh_3", events: ["c"], status: "failing", failureCount: 6 }),
    ]);
    expect(edges.map((e) => [e.id, e.tone, e.dashed])).toEqual([
      ["a->wh_1", "success", false],
      ["b->wh_1", "success", false],
      ["a->wh_2", "muted", true],
      ["c->wh_3", "error", false],
    ]);
  });

  it("counts subscribers and keeps topics the catalog no longer lists", () => {
    const hooks = [
      hook({ events: ["a", "old"] }),
      hook({ id: "2", events: ["a"] }),
    ];
    expect(subscriberCounts(hooks).get("a")).toBe(2);
    expect(boardTopics(["a", "b"], hooks)).toEqual(["a", "b", "old"]);
  });
});

describe("figures", () => {
  it("never shows an unknown rate as 0%", () => {
    expect(formatRate(null)).toBe("No data");
    expect(formatRate(0)).toBe("0%");
    expect(formatRate(1)).toBe("100%");
    expect(formatRate(0.9234)).toBe("92%");
    expect(formatRate(0.9951)).toBe("99.5%");
  });

  it("formats latency, unknown included", () => {
    expect(formatLatency(null)).toBe("No data");
    expect(formatLatency(182.4)).toBe("182 ms");
    expect(formatLatency(1420)).toBe("1.4 s");
  });

  it("splits a URL into host and path", () => {
    expect(splitUrl("https://api.one.xyz/hooks?x=1")).toEqual({
      host: "api.one.xyz",
      path: "/hooks?x=1",
    });
    expect(splitUrl("https://api.one.xyz/")).toEqual({
      host: "api.one.xyz",
      path: "",
    });
    expect(splitUrl("not a url")).toEqual({ host: "not a url", path: "" });
  });

  it("indents JSON and leaves anything else as it came", () => {
    expect(prettyJson('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyJson("ok")).toBe("ok");
    expect(prettyJson(null)).toBeNull();
  });
});

describe("api board", () => {
  const groups = resourceGroups([
    endpoint({ id: "1", group: "Contacts", method: "GET", scope: "read" }),
    endpoint({ id: "2", group: "Contacts", method: "POST", scope: "write" }),
    endpoint({
      id: "3",
      group: "Transactional email",
      method: "POST",
      scope: "send",
    }),
  ]);

  it("groups endpoints with read and write counts", () => {
    expect(groups.map((g) => [g.group, g.reads, g.writes])).toEqual([
      ["Contacts", 1, 1],
      ["Transactional email", 0, 1],
    ]);
  });

  it("reaches only what a key's scope may call", () => {
    expect([...reachableGroups("read_write", groups)]).toEqual([
      "Contacts",
      "Transactional email",
    ]);
    expect([...reachableGroups("read_only", groups)]).toEqual(["Contacts"]);
    expect([...reachableGroups("send_only", groups)]).toEqual([
      "Transactional email",
    ]);
  });

  it("reads a key as in use, idle or never used", () => {
    const now = Date.parse("2026-12-09T12:00:00Z");
    expect(keyActivity({ lastUsedAt: "2026-12-09T11:50:00Z" }, now)).toBe(
      "recent"
    );
    expect(keyActivity({ lastUsedAt: "2026-12-09T10:00:00Z" }, now)).toBe(
      "idle"
    );
    expect(keyActivity({ lastUsedAt: null }, now)).toBe("never");
  });

  it("draws keys into the hub and the hub out to every group", () => {
    const now = Date.parse("2026-12-09T12:00:00Z");
    const edges = apiEdges(
      [
        key({ lastUsedAt: "2026-12-09T11:59:00Z" }),
        key({
          id: "k2",
          status: "expiring",
          lastUsedAt: "2026-12-01T00:00:00Z",
        }),
        key({ id: "k3" }),
      ],
      groups,
      now
    );
    expect(edges.map((e) => [e.id, e.tone, e.dashed])).toEqual([
      ["k1->hub", "primary", false],
      ["k2->hub", "warning", false],
      ["k3->hub", "muted", true],
      ["hub->Contacts", "muted", false],
      ["hub->Transactional email", "muted", false],
    ]);
  });
});
