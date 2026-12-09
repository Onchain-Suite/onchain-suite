// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/transactional/contracts`; add a file's types here when you add it.
export type {
  BounceType,
  CancelResult,
  EmailDetail,
  EmailEnvironment,
  EmailEvent,
  EmailEventType,
  EmailListFilters,
  EmailListPage,
  EmailRecipient,
  EmailStatus,
  EmailSummary,
  EmailTag,
  RecipientKind,
  RecipientStatus,
  RecipientType,
  RescheduleResult,
  SuspensionReason,
} from "./emails";
export type { EmailLayout, SaveLayoutInput } from "./layouts";
export type { OtpPurpose, SendOtpInput, SendOtpResult } from "./otp";
export type {
  EmailSettings,
  SimulatorAddresses,
  UpdateEmailSettingsInput,
} from "./settings";
export type {
  CreateTemplateInput,
  EmailTemplate,
  NoticeClass,
  SendTemplateTestInput,
  TemplateContent,
  TemplateListPage,
  TemplateRender,
  TemplateSummary,
  TemplateVariable,
  TemplateVersion,
  TemplateWarning,
  UpdateTemplateInput,
  ValidateTemplateInput,
} from "./templates";
export type {
  ChainTrigger,
  CreateTriggerInput,
  SimulateTriggerInput,
  SimulateTriggerResult,
} from "./triggers";
