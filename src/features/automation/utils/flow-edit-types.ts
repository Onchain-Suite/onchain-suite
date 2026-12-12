import type {
  FlowEdgeLike,
  FlowNodeLike,
} from "@/automation/utils/flow-tree-types";

export interface Graph<N extends FlowNodeLike, E extends FlowEdgeLike> {
  nodes: N[];
  edges: E[];
}

export type MakeEdge<E> = (
  source: string,
  target: string,
  handle: string | null
) => E;
