import { isJsonObject } from "@/lib/utils";

import { emailTemplates as fallbackEmailTemplates } from "@/automation/data";
import type { EmailTemplateOption } from "@/automation/types";
import { pickText } from "@/automation/utils/coerce";

const fallbackTemplateOptions = (): EmailTemplateOption[] =>
  fallbackEmailTemplates.map((template) => ({
    ...template,
    source: undefined,
  }));

/** Fetched email templates, normalized; the library fallback when none parse. */
export const normalizeEmailTemplates = (
  fetched: unknown[]
): EmailTemplateOption[] => {
  if (fetched.length === 0) return fallbackTemplateOptions();

  const normalized = fetched
    .map((template) => {
      if (!isJsonObject(template)) return null;
      const record = template as Record<string, unknown>;
      const id = pickText(record.id, record.templateId, record.slug);
      const name = pickText(record.name, record.title, record.subject);
      if (id.length === 0 || name.length === 0) return null;
      const description = pickText(
        record.previewText,
        record.description,
        record.summary
      );
      return {
        id,
        name,
        subject: pickText(record.subject, name),
        category: pickText(record.category, record.folder, "Template"),
        previewText: description,
        body: pickText(record.body, record.html),
        source: pickText(record.source, record.provider),
      };
    })
    .filter((template): template is Required<EmailTemplateOption> =>
      Boolean(template)
    );

  return normalized.length > 0 ? normalized : fallbackTemplateOptions();
};
