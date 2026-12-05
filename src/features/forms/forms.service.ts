import { formsAnalyticsService } from "./forms-analytics.service";
import { formsCrudService } from "./forms-crud.service";
import { formsSubmissionsService } from "./forms-submissions.service";

export type {
  CaptureFieldSpec,
  CaptureFieldType,
  CaptureForm,
  CreateFormInput,
  FormAfterSubmit,
  FormAnalyticsFunnel,
  FormAnalyticsRange,
  FormAppearance,
  FormBg,
  FormButton,
  FormCompletion,
  FormCorners,
  FormDisplaySettings,
  FormMeta,
  FormSubmission,
  FormTiming,
  FormTrigger,
  SubmissionsPage,
  SubmissionsPageParams,
  UpdateFormInput,
} from "./contracts";
export {
  DEFAULT_AFTER_SUBMIT,
  DEFAULT_APPEARANCE,
  DEFAULT_DISPLAY,
  DEFAULT_META,
  DEFAULT_TIMING,
  readDisplaySettings,
  readFormMeta,
  writeDisplaySettings,
  writeFormMeta,
} from "./utils/form-settings";

/**
 * Entry of the forms API: composes the per-family service objects so
 * `formsService.x(...)` keeps working for every caller (and stays mockable as
 * one object in tests).
 */
export const formsService = {
  ...formsCrudService,
  ...formsSubmissionsService,
  ...formsAnalyticsService,
};
