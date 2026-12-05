// Backend contracts of this feature, types only (CLAUDE.md Section 15.2).
// Import as `@/presend/contracts`; add a file's types here when you add it.
export type {
  EditorSaveBlockCheck,
  EmailSaveBlockClearedMessage,
  EmailSaveBlockedMessage,
} from "./editor-messages";
export type {
  AutomationPresendGraph,
  PresendAckBody,
  PresendAckRequiredBody,
  PresendBlockCode,
  PresendBlockedBody,
  PresendCheck,
  PresendCode,
  PresendOutcome,
  PresendResult,
  PresendValidationError,
  PresendWarnCode,
} from "./presend";
