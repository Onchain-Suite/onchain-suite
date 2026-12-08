import { describe, expect, it } from "vitest";

import {
  buildGraphKey,
  buildIssuesByNodeId,
  collectEmailNodeIds,
  countTriggers,
  decorateCanvasNodes,
  flowChainOf,
  hasEmailNode,
  hasOnchainTriggerNode,
  labelForNodeId,
  makeEdge,
  patchNodeData,
  resolveNodeShape,
  triggerEventTypeOf,
} from "./builder-nodes";
import type { Edge, Node } from "@/automation/types/flow-graph";

const node = (
  id: string,
  type: string,
  data: Record<string, unknown> = {}
): Node => ({ id, type, position: { x: 0, y: 0 }, data });

describe("makeEdge", () => {
  it("carries the handle only when there is one", () => {
    const plain = makeEdge("a", "b", null);
    expect(plain).toMatchObject({ source: "a", target: "b" });
    expect("sourceHandle" in plain).toBe(false);
    expect(makeEdge("a", "b", "yes").sourceHandle).toBe("yes");
    expect(makeEdge("a", "b", null).id).toMatch(/^e-a-b-out-/);
  });
});

describe("labelForNodeId", () => {
  const nodes = [node("a", "wait", { label: " Pause " }), node("b", "wait")];
  it("uses the step's own label, then its kind, then 'Deleted step'", () => {
    expect(labelForNodeId(nodes, "a")).toBe("Pause");
    expect(labelForNodeId(nodes, "b")).toBe("Wait");
    expect(labelForNodeId(nodes, "zzz")).toBe("Deleted step");
  });
});

describe("buildGraphKey", () => {
  it("changes when a step's data or an edge changes", () => {
    const edges: Edge[] = [{ id: "e", source: "a", target: "b" }];
    const base = buildGraphKey([node("a", "wait", { x: 1 })], edges);
    expect(buildGraphKey([node("a", "wait", { x: 1 })], edges)).toBe(base);
    expect(buildGraphKey([node("a", "wait", { x: 2 })], edges)).not.toBe(base);
    expect(buildGraphKey([node("a", "wait", { x: 1 })], [])).not.toBe(base);
  });
});

describe("trigger reads", () => {
  const trigger = node("t", "trigger", {
    triggerType: "swap_completed",
    type: "swap_completed",
    chain: "base",
  });
  it("reads the chain off the trigger, undefined when none", () => {
    expect(flowChainOf([trigger])).toBe("base");
    expect(flowChainOf([node("w", "wait")])).toBeUndefined();
    expect(flowChainOf([node("t", "trigger", { chain: "" })])).toBeUndefined();
  });

  it("counts triggers by renderer key or canonical type", () => {
    expect(countTriggers([trigger, node("w", "wait")])).toBe(1);
    expect(countTriggers([node("x", "swap_completed")])).toBe(1);
  });

  it("maps the trigger to its goal event", () => {
    expect(triggerEventTypeOf([node("w", "wait")])).toBeUndefined();
    expect(typeof triggerEventTypeOf([trigger])).toMatch(/string|undefined/);
  });

  it("flags an on-chain trigger but not the DeFi or off-chain ones", () => {
    expect(hasOnchainTriggerNode([trigger])).toBe(true);
    expect(
      hasOnchainTriggerNode([
        node("d", "trigger", { triggerType: "defi_health_factor" }),
      ])
    ).toBe(false);
    expect(
      hasOnchainTriggerNode([
        node("e", "trigger", { triggerType: "email_opened" }),
      ])
    ).toBe(false);
  });
});

describe("email nodes", () => {
  it("detects a send-email step by key, nodeType or actionType", () => {
    expect(hasEmailNode([node("a", "email")])).toBe(true);
    expect(hasEmailNode([node("a", "x", { nodeType: "send_email" })])).toBe(
      true
    );
    expect(hasEmailNode([node("a", "x", { actionType: "send_email" })])).toBe(
      true
    );
    expect(hasEmailNode([node("a", "wait")])).toBe(false);
  });

  it("collects campaign and design ids", () => {
    expect(
      collectEmailNodeIds([
        node("a", "email", { campaignId: "c1", designId: "d1" }),
        node("b", "email", { campaignId: "c2" }),
        node("c", "wait"),
      ])
    ).toEqual({ campaignIds: ["c1", "c2"], designIds: ["d1"] });
  });
});

describe("patchNodeData", () => {
  it("merges into one node and keeps the rest by reference", () => {
    const a = node("a", "wait", { x: 1 });
    const b = node("b", "wait", { y: 2 });
    const out = patchNodeData([a, b], "a", { z: 3 });
    expect(out[0].data).toEqual({ x: 1, z: 3 });
    expect(out[1]).toBe(b);
  });
});

describe("resolveNodeShape", () => {
  it("renders every trigger with the trigger node and sets triggerType", () => {
    expect(resolveNodeShape("swap_completed", "Swap", true)).toEqual({
      category: "trigger",
      rendererType: "trigger",
      data: {
        label: "Swap",
        nodeType: "swap_completed",
        triggerType: "swap_completed",
      },
    });
  });

  it("maps an action type to its renderer and sets actionType", () => {
    expect(resolveNodeShape("send_inapp", "Push", false)).toMatchObject({
      category: "action",
      rendererType: "inapp",
      data: { actionType: "send_inapp" },
    });
    expect(resolveNodeShape("wait", "Wait", false).rendererType).toBe("wait");
  });
});

describe("buildIssuesByNodeId", () => {
  it("keeps an error over a warning, whichever comes first", () => {
    const map = buildIssuesByNodeId([
      { id: "1", severity: "warning", nodeId: "a", message: "w" },
      { id: "2", severity: "error", nodeId: "a", message: "e" },
      { id: "3", severity: "warning", nodeId: "b", message: "w" },
      { id: "4", severity: "error", message: "no node" },
    ] as never);
    expect(map.get("a")).toBe("error");
    expect(map.get("b")).toBe("warning");
    expect(map.size).toBe(2);
  });
});

describe("decorateCanvasNodes", () => {
  const ctx = {
    edges: [] as Edge[],
    issuesByNodeId: new Map<string, "error" | "warning">([["a", "error"]]),
    watchTriggers: [{ nodeId: "a", live: true, lastEventAt: "t" }],
    subscriptionsKnown: true,
  };

  it("rings an offending step and reports its subscription", () => {
    const [a, b] = decorateCanvasNodes(
      [node("a", "trigger"), node("b", "wait")],
      ctx
    );
    expect(a.className).toContain("ring-error/70");
    expect(b.className).toBeUndefined();
    expect(a.data.watchLive).toBe(true);
    expect(a.data.watchLastEventAt).toBe("t");
    expect(typeof a.data.needsSetup).toBe("boolean");
  });

  it("never reads an unavailable subscription as dead", () => {
    const [a] = decorateCanvasNodes([node("a", "trigger")], {
      ...ctx,
      subscriptionsKnown: false,
    });
    expect(a.data.watchLive).toBeUndefined();
  });
});
