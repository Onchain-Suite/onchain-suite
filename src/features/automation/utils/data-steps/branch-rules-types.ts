import type { ConditionNode } from "@/automation/contracts";

/*
 * An If / else's paths as the panel edits them, and their wire shape
 * (`data.branches[] = { label?, condition, target }` plus `defaultTarget`).
 *
 * The canvas draws a branch as two paths, Yes and No. A path's `target` in
 * the panel is "" when it follows the Yes path (and `defaultTarget` "" when
 * everyone else follows No), and is only resolved to a node id at the wire
 * boundary. Storing the first step's id instead would go stale the moment a
 * step is added at the top of the path: the contact would skip it.
 *
 * Rules saved before contact conditions (`{ field, operator, value }`) read
 * a flat key on the entry context, with quirks the runtime keeps on purpose.
 * They are shown read-only, with a Convert action, and saved untouched.
 */

export interface ConditionPath {
  id: string;
  kind: "condition";
  label: string;
  /** Null until the first rule is added. */
  condition: ConditionNode | null;
  /** A node id, or "" for the Yes path. */
  target: string;
}

export interface LegacyPath {
  id: string;
  kind: "legacy";
  field: string;
  operator: string;
  value: unknown;
  target: string;
}

export type BranchPath = ConditionPath | LegacyPath;
