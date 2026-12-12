/** A node as far as this module cares: a type and a config blob. */
export interface WireNodeLike {
  id?: string;
  type?: string;
  data?: unknown;
  [key: string]: unknown;
}

export interface WireEdgeLike {
  source?: string;
  target?: string;
  [key: string]: unknown;
}
