/*
 * Reading `/emails/templates` responses into typed values. Pure. Parsing is
 * tolerant on purpose: the backend is being built against the same brief,
 * and a field it names slightly differently (`version` vs `n`, the draft
 * nested or flat) should still render rather than blank the editor.
 */

import { isJsonObject } from "@/lib/utils";

import type {
  EmailTemplate,
  NoticeClass,
  TemplateContent,
  TemplateRender,
  TemplateSummary,
  TemplateVariable,
  TemplateVersion,
  TemplateWarning,
} from "../contracts";

export const asString = (v: unknown): string =>
  typeof v === "string" ? v : "";
export const asNullableString = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;
const asVersion = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null;
const asStrings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
export const isPresent = <T>(v: T | null): v is T => v !== null;

const normalizeVariable = (raw: unknown): TemplateVariable | null => {
  if (typeof raw === "string" && raw) {
    return { name: raw, required: false, default: null };
  }
  if (!isJsonObject(raw)) return null;
  const name = asString(raw.name);
  if (!name) return null;
  const def = raw.default;
  return {
    name,
    required: raw.required === true,
    default:
      typeof def === "string"
        ? def
        : typeof def === "number"
          ? String(def)
          : null,
  };
};

/** The content at `raw`: subject, html, text and variables. */
export const normalizeContent = (raw: unknown): TemplateContent => {
  const obj = isJsonObject(raw) ? raw : {};
  const content: TemplateContent = {
    subject: asString(obj.subject),
    html: asNullableString(obj.html),
    text: asNullableString(obj.text),
    variables: Array.isArray(obj.variables)
      ? obj.variables.map(normalizeVariable).filter(isPresent)
      : [],
  };
  // Draft T2/T3 fields stay absent until the backend sends them, which is how
  // the editor knows whether to offer them.
  if ("preheader" in obj) content.preheader = asNullableString(obj.preheader);
  if ("layout_id" in obj) content.layout_id = asNullableString(obj.layout_id);
  return content;
};

const asNotice = (v: unknown): NoticeClass | undefined =>
  v === "required" || v === "optional" ? v : undefined;

/** The newest version number, whichever name the backend gives it. */
const latestVersionOf = (obj: Record<string, unknown>): number | null =>
  asVersion(obj.latest_version) ??
  asVersion(obj.published_version) ??
  (isJsonObject(obj.latest_version)
    ? asVersion(obj.latest_version.version)
    : null);

export const normalizeTemplate = (raw: unknown): EmailTemplate | null => {
  if (!isJsonObject(raw)) return null;
  const id = asString(raw.id);
  if (!id) return null;
  return {
    id,
    name: asString(raw.name) || id,
    alias: asNullableString(raw.alias),
    // The draft is nested per the brief; a flat template carries it at the top.
    draft: normalizeContent(isJsonObject(raw.draft) ? raw.draft : raw),
    latest_version: latestVersionOf(raw),
    created_at: asString(raw.created_at),
    updated_at: asString(raw.updated_at) || asString(raw.created_at),
    archived_at: asNullableString(raw.archived_at),
    ...(asNotice(raw.notice) ? { notice: asNotice(raw.notice) } : {}),
  };
};

const optionalFlag = (raw: Record<string, unknown>, key: string) =>
  typeof raw[key] === "boolean" ? { [key]: raw[key] } : {};

export const normalizeSummary = (raw: unknown): TemplateSummary | null => {
  const t = normalizeTemplate(raw);
  if (!t || !isJsonObject(raw)) return null;
  const { draft, ...rest } = t;
  return {
    ...rest,
    subject: draft.subject,
    ...optionalFlag(raw, "has_html"),
    ...optionalFlag(raw, "has_text"),
    ...optionalFlag(raw, "has_unpublished_changes"),
    ...(typeof raw.sent_30d === "number" && raw.sent_30d >= 0
      ? { sent_30d: Math.floor(raw.sent_30d) }
      : {}),
  };
};

export const normalizeVersion = (raw: unknown): TemplateVersion | null => {
  if (!isJsonObject(raw)) return null;
  const version = asVersion(raw.version) ?? asVersion(raw.n);
  if (version === null) return null;
  return {
    ...normalizeContent(raw),
    version,
    published_at: asString(raw.published_at) || asString(raw.created_at),
  };
};

const normalizeWarning = (raw: unknown): TemplateWarning | null => {
  if (typeof raw === "string" && raw) return { code: null, message: raw };
  if (!isJsonObject(raw)) return null;
  const message = asString(raw.message);
  if (!message) return null;
  return { code: asNullableString(raw.code), message };
};

export const normalizeRender = (raw: unknown): TemplateRender => {
  const obj = isJsonObject(raw) ? raw : {};
  return {
    subject: asString(obj.subject),
    html: asNullableString(obj.html),
    text: asNullableString(obj.text),
    missing: asStrings(obj.missing),
    unknown: asStrings(obj.unknown),
    warnings: Array.isArray(obj.warnings)
      ? obj.warnings.map(normalizeWarning).filter(isPresent)
      : [],
  };
};

/** A list as `{ data, … }` or a bare array. */
export const rowsOf = (root: unknown): unknown[] =>
  Array.isArray(root)
    ? root
    : isJsonObject(root) && Array.isArray(root.data)
      ? root.data
      : [];
