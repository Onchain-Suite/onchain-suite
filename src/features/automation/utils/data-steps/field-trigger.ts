/*
 * The "Contact field changes" trigger as the panel edits it. The public
 * entry: the implementation is split into `field-trigger-*` files (choices,
 * read/write, summary and setup issues).
 */
export type {
  FieldTriggerChoice,
  FieldTriggerValueInput,
} from "./field-trigger-choices";
export { fieldTriggerChoices } from "./field-trigger-choices";
export type { ReadFieldTriggerChoiceParams } from "./field-trigger-read";
export {
  parseTriggerNumber,
  readFieldTriggerChoice,
  writeFieldTriggerChoice,
} from "./field-trigger-read";
export type { FieldTriggerSummaryParams } from "./field-trigger-summary";
export {
  fieldTriggerSetupIssue,
  fieldTriggerSummary,
} from "./field-trigger-summary";
