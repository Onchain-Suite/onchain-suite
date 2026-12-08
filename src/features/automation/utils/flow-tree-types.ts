/**
 * The automation graph as the builder's canvas draws it: top to bottom, from
 * the trigger, with a branch's Yes and No paths side by side and joined back
 * up where they meet. Nothing is placed by hand: the layout is read off the
 * nodes and edges the backend stores, so any graph it accepts can be drawn.
 *
 * Pure, no React, no graph library: the canvas renders the result and
 * `flow-edit.ts` changes the graph at the slots it names.
 */

export interface FlowNodeLike {
  id: string;
  type?: string;
  data?: unknown;
}

export interface FlowEdgeLike {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  /** The backend's own path name; `timeout` out of a wait-until-event. */
  label?: unknown;
}

/**
 * A place a step can go: on an edge (`target` set) or at the open end of a
 * path (`target` null). A step after a branch sits on several at once, one
 * per path that reaches it, which is why a position is a list of slots.
 */
export interface Slot {
  source: string;
  handle: string | null;
  target: string | null;
  edgeId: string | null;
}

/** A fork's paths: an If / else's Yes and No, or a wait-until-event's
 *  "did it" (matched) and "didn't happen in time" (timeout). */
export type BranchHandle = "yes" | "no" | "matched" | "timeout";

export type FlowItem =
  | { kind: "step"; id: string }
  | {
      kind: "branch";
      id: string;
      paths: { handle: BranchHandle; path: FlowPath }[];
    };

export interface FlowStep {
  /** Where a step inserted just above this one goes. */
  slots: Slot[];
  item: FlowItem;
}

export interface FlowPath {
  steps: FlowStep[];
  /** The "+" at the end of the path; empty when nothing can follow. */
  tails: Slot[];
}

/** One trigger's own run of first steps, before the shared flow. */
export interface FlowLane {
  root: string;
  path: FlowPath;
}

export interface FlowTree {
  /** The triggers (ways in), OR-joined: a wallet enters when any one fires.
   *  Empty when the flow has none yet. */
  roots: string[];
  /** True when each trigger has its own first steps (the lanes below) before
   *  everyone converges onto `path`. False means one shared flow from the
   *  triggers. Only ever true with more than one trigger. */
  split: boolean;
  /** One lane per trigger when `split`; empty otherwise. A lane runs from its
   *  trigger to the step every trigger reaches (the start of `path`). */
  lanes: FlowLane[];
  /** The shared flow: the whole flow when not split, or what everyone does
   *  once the lanes converge when split. */
  path: FlowPath;
  /** Steps no path reaches, so a hand-wired graph never loses one. */
  detached: string[];
}
