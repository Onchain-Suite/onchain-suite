import { campaignsAnalyticsService } from "./campaigns-analytics.service";
import { campaignsAudienceService } from "./campaigns-audience.service";
import { campaignsChannelsService } from "./campaigns-channels.service";
import { campaignsContentService } from "./campaigns-content.service";
import { campaignsCoreService } from "./campaigns-core.service";
import { campaignsGoalsService } from "./campaigns-goals.service";

/**
 * Entry of the campaigns API. Transport is split by API family into the
 * sibling `campaigns-*.service.ts` files; this composes them so
 * `campaignsService.x(...)` keeps working unchanged. Wire types live in
 * `./contracts` and are re-exported below.
 */
export const campaignsService = {
  ...campaignsCoreService,
  ...campaignsGoalsService,
  ...campaignsAudienceService,
  ...campaignsContentService,
  ...campaignsChannelsService,
  ...campaignsAnalyticsService,
};

export type {
  CampaignActivityParams,
  CampaignAnalytics,
  CampaignAnalyticsOverview,
  CampaignAnalyticsPeriod,
  CampaignAnalyticsSummary,
  CampaignAudienceEstimate,
  CampaignAudienceSelection,
  CampaignCalendarItem,
  CampaignChannelSendResult,
  CampaignContentMetadata,
  CampaignEditorContent,
  CampaignEditorSession,
  CampaignEmailFunnel,
  CampaignInAppFunnel,
  CampaignPushContent,
  CampaignRenderRequest,
  CampaignRenderResponse,
  CampaignScheduleSettings,
  CampaignSendInAppResult,
  CampaignSendTestResult,
  CampaignStatusSplit,
  CampaignSummaryRow,
  CampaignSummaryTotals,
  CampaignTimeSeriesPoint,
  CampaignTimeSeriesResponse,
  CampaignTrackingSettings,
  CampaignTypeItem,
  CampaignValidateResult,
  DiscordSendResult,
  ListCampaignsParams,
  PushDelivery,
  PushExpiresDays,
  PushFrequency,
  PushMaxPerSession,
  PushPlacement,
  PushTrigger,
  WhatsappContent,
} from "./contracts";
export { toSendProgress } from "./utils/campaign-mappers";
