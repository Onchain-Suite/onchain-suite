import { pathNodeIds } from "@/automation/utils/flow-tree-paths";
import type { FlowPath, FlowTree } from "@/automation/utils/flow-tree-types";

/** The step a branch's paths lead to once they meet, if they do. */
export function branchJoin(path: FlowPath, branchId: string): string | null {
  for (const s of path.steps) {
    if (s.item.kind !== "branch") continue;
    if (s.item.id === branchId) {
      return (
        s.item.paths.flatMap((p) => p.path.tails).find((t) => t.target)
          ?.target ?? null
      );
    }
    for (const p of s.item.paths) {
      const found = branchJoin(p.path, branchId);
      if (found !== null) return found;
    }
  }
  return null;
}

/** The steps inside a branch's paths, which go with it when it is removed. */
export function branchContents(
  path: FlowPath,
  branchId: string
): string[] | null {
  for (const s of path.steps) {
    if (s.item.kind !== "branch") continue;
    if (s.item.id === branchId)
      return s.item.paths.flatMap((p) => pathNodeIds(p.path));
    for (const p of s.item.paths) {
      const found = branchContents(p.path, branchId);
      if (found) return found;
    }
  }
  return null;
}

/** The path a step sits on, and where on it. */
export function findOnPath(
  path: FlowPath,
  id: string
): { path: FlowPath; index: number } | null {
  const index = path.steps.findIndex((s) => s.item.id === id);
  if (index >= 0) return { path, index };
  for (const s of path.steps) {
    if (s.item.kind !== "branch") continue;
    for (const p of s.item.paths) {
      const found = findOnPath(p.path, id);
      if (found) return found;
    }
  }
  return null;
}

/** Can a step move one place up (-1) or down (1) on its own path? */
export function canNudge(tree: FlowTree, id: string, dir: -1 | 1): boolean {
  const at = findOnPath(tree.path, id);
  if (!at || at.path.steps[at.index].item.kind === "branch") return false;
  const to = at.index + dir;
  return to >= 0 && to < at.path.steps.length;
}

/** A fork's paths by handle, wherever it sits: the shared flow or a lane. */
export function forkPaths(
  tree: FlowTree,
  id: string
): Partial<Record<string, FlowPath>> | null {
  const search = (path: FlowPath): Partial<Record<string, FlowPath>> | null => {
    for (const s of path.steps) {
      if (s.item.kind !== "branch") continue;
      if (s.item.id === id) {
        return Object.fromEntries(s.item.paths.map((p) => [p.handle, p.path]));
      }
      for (const p of s.item.paths) {
        const found = search(p.path);
        if (found) return found;
      }
    }
    return null;
  };
  for (const lane of tree.lanes) {
    const found = search(lane.path);
    if (found) return found;
  }
  return search(tree.path);
}
