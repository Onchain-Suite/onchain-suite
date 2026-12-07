import {
  BRANCH_HANDLES,
  branchEdges,
  forkHandles,
} from "@/automation/utils/flow-tree-forks";
import type {
  BranchHandle,
  FlowEdgeLike,
  FlowLane,
  FlowNodeLike,
  FlowPath,
  FlowStep,
  FlowTree,
  Slot,
} from "@/automation/utils/flow-tree-types";

export function buildFlowTree(
  nodes: FlowNodeLike[],
  edges: FlowEdgeLike[],
  isTrigger: (n: FlowNodeLike) => boolean,
  /** Draw each trigger's own first steps before the shared flow. Ignored with
   *  one trigger, where there is nothing to lay side by side. */
  split = false
): FlowTree {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Map<string, FlowEdgeLike[]>();
  for (const e of edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) continue;
    out.set(e.source, [...(out.get(e.source) ?? []), e]);
  }

  /** The edge a step continues along, for one handle (null: a plain step). */
  const edgeFrom = (id: string, handle: string | null) => {
    const list = out.get(id) ?? [];
    const handles = forkHandles(byId.get(id));
    if (!handles) return list[0] ?? null;
    return branchEdges(list, handles)[handle as BranchHandle] ?? null;
  };

  /* The main line from a step: itself, then whatever follows it, and past a
     branch, whatever follows its join. Two paths meet at the first step on
     both of their main lines. */
  const spineMemo = new Map<string, string[]>();
  const joinMemo = new Map<string, string | null>();
  const spine = (id: string, guard: Set<string>): string[] => {
    const memo = spineMemo.get(id);
    if (memo) return memo;
    if (guard.has(id)) return [];
    const g = new Set(guard).add(id);
    let rest: string[];
    if (forkHandles(byId.get(id))) {
      const j = joinOf(id, g);
      rest = j ? spine(j, g) : [];
    } else {
      const e = edgeFrom(id, null);
      rest = e ? spine(e.target, g) : [];
    }
    const result = [id, ...rest];
    spineMemo.set(id, result);
    return result;
  };
  const joinOf = (id: string, guard: Set<string>): string | null => {
    if (joinMemo.has(id)) return joinMemo.get(id) ?? null;
    const handles = forkHandles(byId.get(id)) ?? BRANCH_HANDLES;
    const [a, b] = handles.map((h) => edgeFrom(id, h)?.target ?? null);
    let join: string | null = null;
    if (a && b) {
      const onB = new Set(spine(b, guard));
      join = spine(a, guard).find((s) => onB.has(s)) ?? null;
    }
    joinMemo.set(id, join);
    return join;
  };

  const placed = new Set<string>();

  /** Lay out one path, starting on the given slots, until a stop step. */
  const walk = (start: Slot[], stop: Set<string>): FlowPath => {
    const steps: FlowStep[] = [];
    let slots = start;
    for (;;) {
      const target = slots.find((s) => s.target)?.target ?? null;
      // An open end, a join that belongs to an outer path, or a loop back.
      if (!target || stop.has(target) || placed.has(target)) {
        return { steps, tails: slots };
      }
      placed.add(target);
      const node = byId.get(target);
      const handles = forkHandles(node);
      if (handles) {
        const join = joinOf(target, new Set());
        const inner = new Set(stop);
        if (join) inner.add(join);
        const paths = handles.map((handle) => {
          const e = edgeFrom(target, handle);
          const first: Slot = {
            source: target,
            handle,
            target: e?.target ?? null,
            edgeId: e?.id ?? null,
          };
          return { handle, path: walk([first], inner) };
        });
        steps.push({ slots, item: { kind: "branch", id: target, paths } });
        slots = paths.flatMap((p) => p.path.tails);
        // Paths that never meet: whatever follows hangs off every open end.
        if (!join) return { steps, tails: slots };
      } else {
        steps.push({ slots, item: { kind: "step", id: target } });
        const e = edgeFrom(target, null);
        slots = [
          {
            source: target,
            handle: null,
            target: e?.target ?? null,
            edgeId: e?.id ?? null,
          },
        ];
      }
    }
  };

  const roots = nodes.filter(isTrigger).map((n) => n.id);
  for (const r of roots) placed.add(r);
  // A trigger's own entry slot: just that trigger's edge (or none yet). An
  // empty edgeId means the slot has no edge, so pointSlotsAt adds one.
  const entrySlot = (r: string): Slot => {
    const e = edgeFrom(r, null);
    return {
      source: r,
      handle: null,
      target: e?.target ?? null,
      edgeId: e?.id ?? null,
    };
  };

  // Split only makes sense with more than one way in.
  const laned = split && roots.length > 1;

  if (laned) {
    // Each trigger keeps its own lane up to the first step every trigger
    // reaches; from there the flow is shared ("Then everyone"). The triggers
    // behave like a branch's paths that join back up.
    const rootGuard = new Set(roots);
    const laneSpines = roots.map((r) => {
      const e = edgeFrom(r, null);
      return e ? spine(e.target, rootGuard) : [];
    });
    // The join is the first step present on every trigger's main line.
    const others = laneSpines.slice(1).map((l) => new Set(l));
    const join =
      laneSpines[0]?.find((id) => others.every((s) => s.has(id))) ?? null;
    const stop = join ? new Set([join]) : new Set<string>();
    const lanes: FlowLane[] = roots.map((r) => ({
      root: r,
      path: walk([entrySlot(r)], stop),
    }));
    // Everyone's flow starts where the lanes meet: it sits on every lane's open
    // end, so a step added there rewires all of them into it.
    const tails = lanes.flatMap((l) => l.path.tails);
    const path: FlowPath = join
      ? walk(tails, new Set())
      : { steps: [], tails: [] };
    const detached = nodes
      .filter((n) => !placed.has(n.id) && n.type !== "placeholder")
      .map((n) => n.id);
    return { roots, split: true, lanes, path, detached };
  }

  // Not split: one entry slot per trigger, all pointing at the shared first
  // step, so inserting on the first line rewires EVERY trigger into the new
  // step and the triggers stay OR-joined.
  const entry: Slot[] = roots.map(entrySlot);
  const path: FlowPath = entry.length
    ? walk(entry, new Set())
    : { steps: [], tails: [] };
  const detached = nodes
    .filter((n) => !placed.has(n.id) && n.type !== "placeholder")
    .map((n) => n.id);
  return { roots, split: false, lanes: [], path, detached };
}
