// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/integrations/contracts`; add a file's types here when you add it.
export type {
  AcuityAccount,
  AcuityAppointmentType,
  AcuityConnectBody,
  AcuityDeliveryErrorCode,
  AcuityDisconnected,
  AcuityErrorCode,
  AcuityRouting,
  AcuityStatus,
  AcuityWebhook,
  AcuityWebhooksState,
} from "./acuity";
export type {
  CalcomAttendee,
  CalcomBookingPayload,
  CalcomBookingTrigger,
  CalcomEventIngest,
  CalcomResponseValue,
  CalcomWebhookEnvelope,
} from "./calcom";
export type {
  CalendlyErrorCode,
  CalendlyEventTypeRouting,
  CalendlyLiveState,
  CalendlyRouting,
  CalendlyRoutingRule,
  CalendlyStatus,
  CalendlyWebhookState,
  CalendlyWebhookStatus,
} from "./calendly";
export type {
  CanvaDesign,
  CanvaDesignPage,
  CanvaExport,
  CanvaExportBody,
} from "./canva";
export type {
  CommerceAuthorizeResponse,
  CommerceErrorCode,
  CommerceOrdersSince,
  CommerceProvider,
  CommerceSettings,
  CommerceSettingsState,
  CommerceStatus,
  CommerceStoreInfo,
  CommerceSyncStarted,
  CommerceSyncState,
  CommerceSyncStatus,
  CommerceWebhooksState,
  WooKeysBody,
} from "./commerce";
export type {
  AvailableSmsNumber,
  ConnectionCredentials,
  ConnectionKind,
  ConnectionSummary,
  ConsentImportBody,
  ConsentImportResult,
  ConsentImportRowError,
  DataSyncResult,
  DiscordImportBody,
  DiscordImportResult,
  IdentitySyncResult,
  IterableJob,
  IterableJobState,
  IterableJobStatus,
  MigrationHeld,
  MigrationResult,
  SmsA2pStatus,
  SmsA2pSubmission,
  SmsManagedSetup,
  SmsManagedStatus,
  SmsManagedUsage,
  SmsNumberSearchQuery,
  SmsNumberType,
  SmsOptInLink,
  SmsUsageHistoryEntry,
  SmsUsageItem,
  SmsWebhookSetup,
  WhatsAppEmbeddedCompleteBody,
  WhatsAppEmbeddedResult,
  WhatsAppEmbeddedSettings,
  WhatsAppOptInLink,
  WhatsAppWebhookSetup,
} from "./connections";
export type {
  CreateKeyInput,
  CreateWebhookInput,
  DeliveryOutcome,
  DeliveryTrigger,
  DeveloperKey,
  DeveloperKeyWithToken,
  KeyEnvironment,
  KeyScope,
  KeyStatus,
  RollKeyInput,
  UpdateWebhookInput,
  WebhookDelivery,
  WebhookDeliveryPage,
  WebhookEndpoint,
  WebhookEndpointStats,
  WebhookEndpointWithSecret,
  WebhookStats,
  WebhookStatus,
  WebhookTestResult,
} from "./developer";
export type {
  CatalogEnvironment,
  EventsCatalog,
  EventsCatalogEntry,
} from "./events";
export type {
  FigmaFrame,
  FigmaFrameList,
  FigmaImport,
  FigmaImportBody,
  FigmaScale,
} from "./figma";
export type { Ga4ConnectionBody, Ga4ServiceAccount } from "./ga4";
export type {
  LeadAdsEndpoint,
  LeadAdsEndpointDeleted,
  LeadAdsForm,
  LeadAdsFormBody,
  LeadAdsFormList,
} from "./google-lead-ads";
export type {
  GoogleSheetsAuth,
  GoogleSheetsConfig,
  GoogleSheetsConnectionBody,
  GoogleSheetsOauthStart,
  GoogleSheetsOauthStartBody,
  GoogleSheetsOauthStatus,
  GoogleSheetsPickerToken,
} from "./google-sheets";
export type {
  IdentityWebhook,
  IdentityWebhookSecretBody,
} from "./identity-webhooks";
export type {
  IndexerEndpointCreateBody,
  IndexerEndpointDeleted,
  IndexerProvider,
  IndexerSigningSecretBody,
  IndexerStreamEndpoint,
} from "./indexer-streams";
export type {
  LeadCaptureDeleted,
  LeadConsentMode,
  LeadFormBody,
  LeadRoutingBody,
  LeadRoutingView,
} from "./lead-routing";
export type {
  MetaLeadAdsErrorCode,
  MetaLeadAdsForm,
  MetaLeadAdsFormBody,
  MetaLeadAdsFormList,
  MetaLeadAdsPage,
  MetaLeadAdsPageList,
  MetaLeadAdsStatus,
  MetaLeadAdsSubscribedPage,
  MetaPageSubscriptionState,
} from "./meta-lead-ads";
export type {
  MigrateCollection,
  MigrateCollectionKind,
  MigrateConsent,
  MigrateDiscovery,
  MigrateDuplicates,
  MigrateFieldMapping,
  MigrateFieldTarget,
  MigrateFieldType,
  MigratePreview,
  MigratePreviewRow,
  MigrateSchedule,
  MigrateSelection,
  MigrateSettings,
  MigrateSettingsState,
  MigrateSourceField,
  MigrateSupports,
} from "./migrate-setup";
export type {
  OauthAuthorizeOptions,
  OauthConnector,
  OauthProviderStatus,
  OauthReturnErrorCode,
  OauthStatus,
} from "./oauth";
export type { PushSourceKey, PushSourceStatus } from "./push-sources";
export type {
  ConnectorRunStartOptions,
  ConnectorRunState,
  ConnectorRunStatus,
  ExportJob,
} from "./runs";
export type {
  SlackAlertRule,
  SlackAlertRuleInput,
  SlackAlerts,
  SlackAlertsBody,
  SlackAlertThreshold,
  SlackAlertTopic,
  SlackChannel,
  SlackChannelList,
  SlackTestBody,
  SlackTestResult,
} from "./slack";
export type {
  WordPressDeliveryErrorCode,
  WordPressEndpoint,
  WordPressErrorCode,
  WordPressForm,
  WordPressFormsView,
  WordPressStatus,
  WordPressTestOptIn,
  WordPressTestPlugin,
  WordPressTestSummary,
} from "./wordpress";
