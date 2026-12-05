import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import type {
  EmailSource,
  EmailStepValues,
} from "@/automation/components/flow-automation/step-panel/email-step-fields";
import type { EmailTemplateOption } from "@/automation/types";
import { asString, pickText } from "@/automation/utils/coerce";

/**
 * The email node's explicit sender override. The runtime accepts either
 * `senderEmail` or `from` in node data - `senderEmail` is canonical here, but a
 * graph loaded with `from` (template/older build) stays readable.
 */
export const senderEmailOf = (data: Record<string, unknown>): string =>
  pickText(data.senderEmail, data.from);

/** The values the Send Email panel shows, read off the node's data. */
export const buildEmailStepValues = (
  data: Record<string, unknown>,
  template: EmailTemplateOption | null
): EmailStepValues => ({
  source: (asString(data.emailSource) || "") as EmailSource | "",
  body: asString(data.body),
  templateId: asString(data.templateId),
  templateName: asString(data.templateName) || (template?.name ?? ""),
  subject: asString(data.subject),
  previewText: asString(data.previewText),
  sender: senderEmailOf(data),
});

/** The saved-template picker's options. */
export const toTemplateSelectOptions = (
  templates: EmailTemplateOption[]
): PropertySelectOption[] =>
  templates.map((t) => ({ value: t.id, label: t.name }));

/**
 * Picking a saved template: keep a subject already written; a template fills an
 * empty one.
 */
export const buildTemplatePatch = (
  data: Record<string, unknown>,
  template: EmailTemplateOption | null,
  templateId: string
): Record<string, unknown> => ({
  emailSource: "saved",
  templateId,
  templateName: template?.name ?? "",
  subject: asString(data.subject) || (template?.subject ?? ""),
  previewText: asString(data.previewText) || (template?.previewText ?? ""),
});

/**
 * Setting the sender writes `senderEmail`, and mirrors onto `from` only when the
 * node already carries that alias, so the stale key can't win at runtime.
 */
export const buildSenderPatch = (
  data: Record<string, unknown>,
  next: string
): Record<string, unknown> => {
  const value = next.trim().length > 0 ? next.trim() : undefined;
  return {
    senderEmail: value,
    ...("from" in data ? { from: value } : {}),
  };
};
