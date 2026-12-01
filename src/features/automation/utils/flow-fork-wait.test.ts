import { describe, expect, it } from "vitest";

import { forkPaths, removeStep, setWaitMode } from "./flow-edit";
import {
  buildFlowTree,
  type FlowEdgeLike,
  type FlowNodeLike,
  forkHandles,
  pathNodeIds,
} from "./flow-tree";

/*
 * A wait-until-event draws like an If / else: "Did it" and "Didn't happen in
 * time" side by side, joined back up. The runtime tells the paths apart by
 * the edge's `label` ("timeout"), so a graph saved by the API (labels, no
 * handles) must draw the same as one built on the canvas (handles).
 */

const node = (id: string, type = "email", data?: unknown): FlowNodeLike => ({
  id,
  type,
  data,
});
const untilEvent = (id: string) =>
  node(id, "wait", { mode: "until_event", waitFor: "passport_completed" });
const edge = (
  source: string,
  target: string,
  extra: Partial<FlowEdgeLike> = {}
): FlowEdgeLike => ({
  id: `${source}>${target}${extra.sourceHandle ? `:${extra.sourceHandle}` : ""}${typeof extra.label === "string" ? `#${extra.label}` : ""}`,
  source,
  target,
  ...extra,
});
const mk = (
  source: string,
  target: string,
  handle: string | null
): FlowEdgeLike => edge(source, target, handle ? { sourceHandle: handle } : {});
const isTrigger = (x: FlowNodeLike) => x.type === "trigger";
const tree = (nodes: FlowNodeLike[], edges: FlowEdgeLike[]) =>
  buildFlowTree(nodes, edges, isTrigger);

/** The edit's result, failing the test when it was refused. */
const must = <T>(g: T | null): T => {
  if (g === null) throw new Error("the edit was refused");
  return g;
};

const pathsOf = (t: ReturnType<typeof tree>, id: string) => {
  const step = t.path.steps.find((s) => s.item.id === id);
  if (step?.item.kind !== "branch") return null;
  return Object.fromEntries(
    step.item.paths.map((p) => [p.handle, pathNodeIds(p.path)])
  );
};

describe("forkHandles", () => {
  it("forks an If / else and a wait-until-event, nothing else", () => {
    expect(forkHandles(node("b", "branch"))).toEqual(["yes", "no"]);
    expect(forkHandles(untilEvent("w"))).toEqual(["matched", "timeout"]);
    expect(forkHandles(node("w", "wait", { seconds: 60 }))).toBeNull();
    expect(forkHandles(node("e"))).toBeNull();
  });
});

describe("a wait-until-event on the canvas", () => {
  it("reads the timeout path off the backend's label", () => {
    // The API.md recipe, as the backend stores it: no handles at all.
    const t = tree(
      [node("t", "trigger"), untilEvent("w"), node("nudge"), node("next")],
      [
        edge("t", "w"),
        edge("w", "next"),
        edge("w", "nudge", { label: "timeout" }),
        edge("nudge", "next"),
      ]
    );
    expect(pathsOf(t, "w")).toEqual({ matched: [], timeout: ["nudge"] });
    // Both paths join at "next", which follows the fork on the main line.
    expect(t.path.steps.map((s) => s.item.id)).toEqual(["w", "next"]);
  });

  it("treats every unlabelled edge as matched, as the runtime does", () => {
    const t = tree(
      [node("t", "trigger"), untilEvent("w"), node("a")],
      [edge("t", "w"), edge("w", "a")]
    );
    expect(pathsOf(t, "w")).toEqual({ matched: ["a"], timeout: [] });
  });

  it("removing it takes both of its paths with it", () => {
    const nodes = [
      node("t", "trigger"),
      untilEvent("w"),
      node("nudge"),
      node("next"),
    ];
    const edges = [
      mk("t", "w", null),
      mk("w", "next", "matched"),
      mk("w", "nudge", "timeout"),
      mk("nudge", "next", null),
    ];
    const g = removeStep({ nodes, edges }, "w", tree(nodes, edges));
    expect(g.nodes.map((n) => n.id)).toEqual(["t", "next"]);
    expect(g.edges.map((e) => `${e.source}>${e.target}`)).toEqual(["t>next"]);
  });
});

describe("setWaitMode", () => {
  const timed = node("w", "wait", { seconds: 172800 });

  it("forks mid-flow: both paths start empty and lead to what followed", () => {
    const nodes = [node("t", "trigger"), timed, node("next")];
    const edges = [mk("t", "w", null), mk("w", "next", null)];
    const g = must(
      setWaitMode(
        { nodes, edges },
        "w",
        "until_event",
        tree(nodes, edges),
        mk,
        {
          mode: "until_event",
        }
      )
    );
    const t = tree(g.nodes, g.edges);
    expect(pathsOf(t, "w")).toEqual({ matched: [], timeout: [] });
    expect(t.path.steps.map((s) => s.item.id)).toEqual(["w", "next"]);
    expect(
      g.edges.filter((e) => e.source === "w").map((e) => e.sourceHandle)
    ).toEqual(["matched", "timeout"]);
  });

  it("forks at the end of a flow with no edges to add", () => {
    const nodes = [node("t", "trigger"), timed];
    const edges = [mk("t", "w", null)];
    const g = must(
      setWaitMode(
        { nodes, edges },
        "w",
        "until_event",
        tree(nodes, edges),
        mk,
        {
          mode: "until_event",
        }
      )
    );
    expect(g.edges).toEqual(edges);
    expect(forkHandles(g.nodes[1])).toEqual(["matched", "timeout"]);
  });

  it("goes back to a fixed time once the timeout path is empty", () => {
    const nodes = [node("t", "trigger"), untilEvent("w"), node("next")];
    const edges = [
      mk("t", "w", null),
      mk("w", "next", "matched"),
      mk("w", "next", "timeout"),
    ];
    const g = must(
      setWaitMode({ nodes, edges }, "w", "duration", tree(nodes, edges), mk, {
        mode: undefined,
        waitFor: undefined,
      })
    );
    expect(g.edges.map((e) => [e.source, e.target, e.sourceHandle])).toEqual([
      ["t", "w", undefined],
      ["w", "next", undefined],
    ]);
    expect(forkHandles(g.nodes[1])).toBeNull();
  });

  it("refuses while the timeout path still has steps on it", () => {
    const nodes = [
      node("t", "trigger"),
      untilEvent("w"),
      node("nudge"),
      node("next"),
    ];
    const edges = [
      mk("t", "w", null),
      mk("w", "next", "matched"),
      mk("w", "nudge", "timeout"),
      mk("nudge", "next", null),
    ];
    const t = tree(nodes, edges);
    expect(
      pathNodeIds(forkPaths(t, "w")?.timeout ?? { steps: [], tails: [] })
    ).toEqual(["nudge"]);
    expect(
      setWaitMode({ nodes, edges }, "w", "duration", t, mk, { mode: undefined })
    ).toBeNull();
  });
});
