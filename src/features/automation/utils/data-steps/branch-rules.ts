/*
 * An If / else's paths as the panel edits them, and their wire shape.
 * The public entry: the implementation is split into `branch-rules-*` files
 * (types, read/write, wire targets, issues, summary).
 */
export type { BranchIssues, BranchPathIssues } from "./branch-rules-issues";
export { branchIssuesOf } from "./branch-rules-issues";
export {
  convertLegacyPath,
  hasConditionPaths,
  newConditionPath,
  readBranchPaths,
  writeBranchPaths,
} from "./branch-rules-read";
export {
  branchSetupIssue,
  conditionBranchSummary,
} from "./branch-rules-summary";
export {
  fillBranchTargets,
  releaseBranchTargets,
} from "./branch-rules-targets";
export type {
  BranchPath,
  ConditionPath,
  LegacyPath,
} from "./branch-rules-types";
