export type BuilderIssueSeverity = "error" | "warning";

export interface BuilderIssue {
  /** Stable React key. */
  id: string;
  severity: BuilderIssueSeverity;
  /** Backend code, or a `local.*` code for a client-side pre-flight check. */
  code: string;
  /** The step this issue belongs to; absent for whole-flow issues. */
  nodeId?: string;
  /** Where in `settings` a goal/exit-rule issue points, e.g. `settings.goal.windowDays`. */
  path?: string;
  /** What is wrong, in plain language. */
  message: string;
  /** How to fix it. */
  hint?: string;
  source: "local" | "server";
}

/** Minimal node shape the pre-flight checks need - keeps this module free of
 *  ReactFlow types so it stays unit-testable. */
export interface IssueGraphNode {
  id: string;
  /** ReactFlow renderer key or canonical backend type. */
  type?: string;
  label: string;
  isTrigger: boolean;
  /** Canonical trigger type (`onchain_event`, `swap_completed`, …) when this is
   *  a trigger - presets imply their own event, the generic one does not. */
  triggerType?: string;
  /** The node's config blob, inspected against the backend's own rules. */
  data?: unknown;
  /** The type the BACKEND will see, when it differs from the canvas renderer
   *  key - checked against the catalogs. */
  wireType?: string;
}

export interface IssueGraphEdge {
  source: string;
  target: string;
}
export interface BuildLocalIssuesParams {
  nodes: IssueGraphNode[];
  edges: IssueGraphEdge[];
  /** The flow sends email but the org has no verified sender identity. */
  emailNeedsSender?: boolean;
  /** Types the backend's catalogs accept. Anything else is rejected with
   *  `UNSUPPORTED_NODE_TYPE`, so it is worth saying so on the canvas rather
   *  than at publish. Omit to skip the check. */
  supportedTypes?: ReadonlySet<string>;
}

export interface LocalParams {
  nodeId?: string;
  severity?: BuilderIssueSeverity;
}
