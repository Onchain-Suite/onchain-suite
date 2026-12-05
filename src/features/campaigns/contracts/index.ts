// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/campaigns/contracts`; add a file's types here when you add it.
export type { ConnectionSummary } from "./connections";
export type {
  CampaignGoal,
  CreateGoalPayload,
  GoalConversionType,
  GoalMeasurement,
  OnchainAction,
} from "./goals";
export type {
  HumanEngagement,
  HumanOpenCounts,
  HumanOpens,
} from "./human-engagement";
export type { CampaignLiftResult, Lift, LiftGoal, LiftVerdict } from "./lift";
export type { SendPreflight, SendPreflightSunset } from "./send-preflight";
