/*
 * What the Templates table says about each template (2.7 demo columns). Pure:
 * no React, no network. A column whose backend field has not shipped yet
 * (draft T1/T2) is left out rather than guessed.
 */

import type { ChainTrigger, NoticeClass, TemplateSummary } from "../contracts";

export const NOTICE_LABEL: Record<NoticeClass, string> = {
  required: "Required",
  optional: "Optional",
};

/** "Version 3 live, with unpublished changes", "Draft, not published". */
export function versionLabel(t: TemplateSummary): string {
  if (!t.latest_version) return "Draft, not published";
  return t.has_unpublished_changes
    ? `Version ${t.latest_version} live, with unpublished changes`
    : `Version ${t.latest_version} live`;
}

/** "HTML and text", "HTML", "Text", or null before the backend says. */
export function formatLabel(t: TemplateSummary): string | null {
  if (t.has_html === undefined && t.has_text === undefined) return null;
  if (t.has_html && t.has_text) return "HTML and text";
  if (t.has_html) return "HTML";
  if (t.has_text) return "Text";
  return "No content yet";
}

/**
 * Who sends it: its chain triggers, or the app for a published template.
 * `triggers` is null while chain triggers are not available.
 */
export function sentByLabel(
  t: TemplateSummary,
  triggers: readonly ChainTrigger[] | null
): string {
  const mine = (triggers ?? []).filter((r) => r.template_id === t.id);
  if (mine.length) {
    return mine.map((r) => `${r.contract_name} · ${r.event}`).join(", ");
  }
  return t.latest_version ? "Your app, by API or SMTP" : "Not sent yet";
}

export interface TemplateColumns {
  notice: boolean;
  format: boolean;
  sent: boolean;
}

/** Which optional columns the rows can fill: shown once any row has the field. */
export function templateColumns(
  rows: readonly TemplateSummary[]
): TemplateColumns {
  return {
    notice: rows.some((r) => r.notice !== undefined),
    format: rows.some((r) => formatLabel(r) !== null),
    sent: rows.some((r) => r.sent_30d !== undefined),
  };
}
