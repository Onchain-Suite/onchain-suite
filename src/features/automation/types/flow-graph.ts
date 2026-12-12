/**
 * The builder's graph shapes. They mirror the backend graph (`nodes` and
 * `edges` with ids, a renderer `type`, a canvas `position` and free-form
 * `data`) and replace the `Node` / `Edge` types that used to come from
 * `reactflow`, which the builder no longer renders with (the canvas is
 * laid out by `flow-tree`).
 */
export interface Node {
  id: string;
  /** Renderer key (`trigger`, `email`, ...). */
  type?: string;
  position: { x: number; y: number };
  /** Extra classes the issue highlight adds to a card. */
  className?: string;
  /** Free-form step settings; the backend owns their shape. */
  data: Record<string, unknown>;
  /** Index signature so a node is assignable to the wire shape (`WireNodeLike`). */
  [key: string]: unknown;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  type?: string;
  label?: unknown;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}
