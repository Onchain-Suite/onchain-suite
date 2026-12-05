// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/campaigns/contracts`; add a file's types here when you add it.
export type {
  CampaignActivityParams,
  CampaignAnalytics,
  CampaignAnalyticsOverview,
  CampaignAnalyticsPeriod,
  CampaignAnalyticsSummary,
  CampaignEmailFunnel,
  CampaignInAppFunnel,
  CampaignStatusSplit,
  CampaignSummaryRow,
  CampaignSummaryTotals,
  CampaignTimeSeriesPoint,
  CampaignTimeSeriesResponse,
} from "./analytics";
export type {
  CampaignAudienceEstimate,
  CampaignAudienceSelection,
} from "./audience";
export type {
  CampaignCalendarItem,
  CampaignTypeItem,
  CampaignValidateResult,
  ListCampaignsParams,
} from "./campaigns";
export type {
  CampaignChannelSendResult,
  CampaignDiscordContent,
  CampaignPushContent,
  CampaignSendInAppResult,
  CampaignXContent,
  DiscordSendResult,
  PushDelivery,
  PushExpiresDays,
  PushFrequency,
  PushMaxPerSession,
  PushPlacement,
  PushTrigger,
  WhatsappContent,
} from "./channels";
export type { ConnectionSummary } from "./connections";
export type {
  CampaignContentMetadata,
  CampaignEditorContent,
  CampaignEditorSession,
  CampaignRenderRequest,
  CampaignRenderResponse,
  CampaignScheduleSettings,
  CampaignSendTestRequest,
  CampaignSendTestResult,
  CampaignTemplateSelection,
  CampaignTrackingSettings,
} from "./content";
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
