import { automationBuilderService } from "./automation-builder.service";
import { automationCrudService } from "./automation-crud.service";
import { automationRuntimeService } from "./automation-runtime.service";
import { automationStatsService } from "./automation-stats.service";

export type {
  AutomationBuilderResponse,
  AutomationRevenueStats,
  AutomationRuntimeTriggerResponse,
  AutomationsCountsResponse,
  AutomationsCreateBody,
  AutomationsCreateResponse,
  AutomationsListParams,
  AutomationsMetricsResponse,
  AutomationsSearchParams,
  AutomationsStatus,
  AutomationStatusUpdateBody,
  AutomationTimeSeriesPeriod,
  AutomationTimeSeriesPoint,
  AutomationTimeSeriesResponse,
  AutomationWatchesResponse,
  AutomationWatchSkip,
  AutomationWatchTrigger,
  BuilderProjectContract,
  BuilderProjectContractsResponse,
  BuilderValidationIssue,
  ContractEventOption,
  ContractEventsResponse,
  ContractInterfaceEvent,
  ContractSuggestion,
  DescribeAutomationResponse,
  DesignEmailContent,
  DiscoveredContract,
  NodeEmailEditorSession,
  OnchainCatalogDefinition,
  OnchainCatalogResponse,
  PresetEventMatch,
  StatsTimeSeriesParams,
  SubmitContractInterfaceParams,
  SubmitContractInterfaceResult,
  SubmittedInterface,
} from "./contracts";

/**
 * Entry of the automations API: composes the per-family service objects so
 * `automationService.x(...)` keeps working for every caller (and stays
 * mockable as one object in tests).
 */
export const automationService = {
  ...automationCrudService,
  ...automationBuilderService,
  ...automationRuntimeService,
  ...automationStatsService,
};
