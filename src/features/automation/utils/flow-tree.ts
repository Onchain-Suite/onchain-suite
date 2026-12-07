/**
 * The automation graph as the builder's canvas draws it. Public entry: the
 * types live in `flow-tree-types.ts`, fork reading in `flow-tree-forks.ts`,
 * the layout in `flow-tree-build.ts` and path helpers in `flow-tree-paths.ts`.
 */

export { buildFlowTree } from "./flow-tree-build";
export {
  BRANCH_HANDLES,
  forkHandles,
  forkTargets,
  isTimeoutEdge,
  isUntilEventWait,
  MAX_TRIGGERS,
  WAIT_HANDLES,
} from "./flow-tree-forks";
export { canUnsplit, pathNodeIds } from "./flow-tree-paths";
export type {
  BranchHandle,
  FlowEdgeLike,
  FlowItem,
  FlowLane,
  FlowNodeLike,
  FlowPath,
  FlowStep,
  FlowTree,
  Slot,
} from "./flow-tree-types";
