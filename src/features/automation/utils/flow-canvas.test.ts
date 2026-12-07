import { describe, expect, it } from "vitest";

import {
  canvasKeyAction,
  clampZoom,
  fitZoom,
  forkOpen,
  slotKey,
  treeHasSteps,
} from "./flow-canvas";
import type { FlowPath, FlowTree } from "@/automation/utils/flow-tree";

const path = (steps = 0, tails: { target?: string }[] = []) =>
  ({
    steps: Array.from({ length: steps }, () => ({})),
    tails: tails.map((t) => ({ source: "s", ...t })),
  }) as unknown as FlowPath;

describe("slotKey", () => {
  it("is empty for no slots", () => {
    expect(slotKey([])).toBe("");
  });
  it("joins source, handle and target, with blanks for missing ones", () => {
    expect(
      slotKey([
        { source: "a", handle: "yes", target: "b" },
        { source: "c" },
      ] as never)
    ).toBe("a:yes>b|c:>");
  });
});

describe("forkOpen", () => {
  it("is open when no path rejoins", () => {
    expect(forkOpen([{ path: path(1, [{}]) }, { path: path() }])).toBe(true);
    expect(forkOpen([])).toBe(true);
  });
  it("is closed when any tail has a target", () => {
    expect(forkOpen([{ path: path(1, [{ target: "x" }]) }])).toBe(false);
  });
});

describe("clampZoom", () => {
  it("clamps both ends and rounds to 2 places", () => {
    expect(clampZoom(0.1)).toBe(0.4);
    expect(clampZoom(9)).toBe(1.25);
    expect(clampZoom(0.8499999)).toBe(0.85);
    expect(clampZoom(1)).toBe(1);
  });
});

describe("treeHasSteps", () => {
  const tree = (main: number, lane: number) =>
    ({
      path: path(main),
      lanes: [{ root: "r", path: path(lane) }],
    }) as unknown as FlowTree;
  it("looks at the shared path and the lanes", () => {
    expect(treeHasSteps(tree(0, 0))).toBe(false);
    expect(treeHasSteps(tree(1, 0))).toBe(true);
    expect(treeHasSteps(tree(0, 2))).toBe(true);
  });
});

describe("fitZoom", () => {
  const base = {
    viewportWidth: 1024,
    viewportHeight: 624,
    stageWidth: 1000,
    stageHeight: 600,
    zoom: 1,
    floor: 0.4,
  };
  it("never zooms in past 100%", () => {
    expect(fitZoom(base)).toBe(1);
  });
  it("takes the tighter ratio", () => {
    expect(fitZoom({ ...base, stageWidth: 2000 })).toBe(0.5);
    expect(fitZoom({ ...base, stageHeight: 1200 })).toBe(0.5);
  });
  it("accounts for the current zoom when measuring the stage", () => {
    expect(
      fitZoom({ ...base, stageWidth: 500, stageHeight: 300, zoom: 0.5 })
    ).toBe(1);
  });
  it("respects the floor", () => {
    expect(fitZoom({ ...base, stageWidth: 100000 })).toBe(0.4);
    expect(fitZoom({ ...base, stageWidth: 100000, floor: 0.7 })).toBe(0.7);
  });
});

describe("canvasKeyAction", () => {
  it("pans with the arrows", () => {
    expect(canvasKeyAction("ArrowUp")).toEqual({ kind: "pan", dx: 0, dy: -60 });
    expect(canvasKeyAction("ArrowRight")).toEqual({
      kind: "pan",
      dx: 60,
      dy: 0,
    });
  });
  it("zooms with + = - 0", () => {
    expect(canvasKeyAction("+")).toEqual({ kind: "zoom", to: "in" });
    expect(canvasKeyAction("=")).toEqual({ kind: "zoom", to: "in" });
    expect(canvasKeyAction("-")).toEqual({ kind: "zoom", to: "out" });
    expect(canvasKeyAction("0")).toEqual({ kind: "zoom", to: "reset" });
  });
  it("ignores everything else, including prototype names", () => {
    expect(canvasKeyAction("a")).toBeNull();
    expect(canvasKeyAction("constructor")).toBeNull();
    expect(canvasKeyAction("")).toBeNull();
  });
});
