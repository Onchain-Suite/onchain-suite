import type { FlowPath, FlowTree } from "@/automation/utils/flow-tree-types";

/** True when the lanes are all empty, so the flow can go back to one shared
 *  line without stranding any step. */
export function canUnsplit(tree: FlowTree): boolean {
  return tree.lanes.every((l) => l.path.steps.length === 0);
}

/** Every step id on a path, nested paths included, in reading order. */
export function pathNodeIds(path: FlowPath): string[] {
  return path.steps.flatMap((s) =>
    s.item.kind === "branch"
      ? [s.item.id, ...s.item.paths.flatMap((p) => pathNodeIds(p.path))]
      : [s.item.id]
  );
}
