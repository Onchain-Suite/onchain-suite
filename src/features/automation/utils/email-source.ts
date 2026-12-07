import type {
  EmailSource,
  EmailStepValues,
} from "@/automation/types/email-step";

/** Where a step's email is currently coming from, for a step saved before `emailSource`. */
export function emailSourceOf(
  v: Pick<EmailStepValues, "source" | "templateId" | "body">
): EmailSource | "" {
  if (v.source) return v.source;
  if (v.templateId) return "saved";
  if (v.body.trim()) return "html";
  return "";
}

/** The size of a string as sent, in whole KB, never below 1 KB. */
export const formatKb = (s: string): string =>
  `${Math.max(1, Math.round(new TextEncoder().encode(s).length / 1024))} KB`;

/** What saving pasted HTML writes: the runtime sends a template over the body, so any template is cleared. */
export const pastedHtmlPatch = (html: string) => ({
  emailSource: "html" as const,
  body: html,
  templateId: "",
  templateName: "",
});
