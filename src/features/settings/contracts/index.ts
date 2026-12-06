// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/settings/contracts`; add a file's types here when you add it.
export type {
  FrequencyCapSettings,
  UpdateFrequencyCapBody,
} from "./frequency-cap";
export type {
  CreateSenderIdentityBody,
  DomainAuthMap,
  DomainAuthState,
  DomainProvisionProvider,
  DomainProvisionRecord,
  DomainProvisionResult,
  DomainStatusResponse,
  SenderDomainRecord,
  SenderIdentity,
  SenderIdentityStatus,
} from "./sender-identities";
export type {
  SendingApproval,
  SendingApprovalLimits,
  SendingApprovalStatus,
  SendingApprovalTier,
  SendingProfile,
  SendingProfileField,
  SendingProjectType,
  UpdateSendingProfileBody,
} from "./sending-approval";
