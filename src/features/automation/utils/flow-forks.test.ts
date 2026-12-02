import { describe, expect, it } from "vitest";

import { forkHandles, forkTargets, isTimeoutEdge } from "./flow-forks";

const edge = (
  source: string,
  target: string,
  sourceHandle: string | null = null,
  label?: string
) => ({ id: `${source}-${target}`, source, target, sourceHandle, label });

describe("forkHandles", () => {
  it("forks a branch into Yes and No, and only a waiting-for-event wait", () => {
    expect(forkHandles({ id: "b", type: "branch" })).toEqual(["yes", "no"]);
    expect(
      forkHandles({ id: "w", type: "wait", data: { mode: "until_event" } })
    ).toEqual(["matched", "timeout"]);
    expect(forkHandles({ id: "w", type: "wait", data: {} })).toBeNull();
    expect(forkHandles({ id: "e", type: "email" })).toBeNull();
  });
});

describe("isTimeoutEdge", () => {
  it("reads the handle or the label the runtime reads", () => {
    expect(isTimeoutEdge(edge("w", "a", "timeout"))).toBe(true);
    expect(isTimeoutEdge(edge("w", "a", null, "Timed_Out"))).toBe(true);
    expect(isTimeoutEdge(edge("w", "a", null, "else"))).toBe(true);
    expect(isTimeoutEdge(edge("w", "a", "matched"))).toBe(false);
    expect(isTimeoutEdge(edge("w", "a"))).toBe(false);
  });
});

describe("forkTargets", () => {
  it("maps a branch's handles to the first step of each path", () => {
    const node = { id: "b", type: "branch" };
    expect(
      forkTargets(node, [edge("b", "y", "yes"), edge("b", "n", "no")])
    ).toEqual({ yes: "y", no: "n" });
  });

  it("fills unlabelled branch edges into whichever path is free", () => {
    const node = { id: "b", type: "branch" };
    expect(forkTargets(node, [edge("b", "n", "no"), edge("b", "x")])).toEqual({
      yes: "x",
      no: "n",
    });
  });

  it("reads an unlabelled edge out of a wait as matched", () => {
    const node = { id: "w", type: "wait", data: { mode: "until_event" } };
    expect(
      forkTargets(node, [edge("w", "t", null, "timeout"), edge("w", "m")])
    ).toEqual({ matched: "m", timeout: "t" });
  });
});
