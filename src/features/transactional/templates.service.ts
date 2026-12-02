"use client";

import { isJsonObject } from "@/lib/utils";

/**
 * Transactional email templates (`/emails/templates`): a draft you edit, and
 * frozen versions that sends name. Contract: the "Full transactional email on
 * staging" brief, NEW 1 (2 Dec 2026). Reached with the dashboard session and
 * `x-org-id`, like the email log.
 *
 * Parsing is tolerant on purpose: the backend is being built against the same
 * brief, and a field it names slightly differently (`version` vs `n`, the
 * draft nested or flat) should still render rather than blank the editor.
 */
import type {
  CreateTemplateInput,
  EmailTemplate,
  TemplateContent,
  TemplateListPage,
  TemplateRender,
  TemplateSummary,
  TemplateVariable,
  TemplateVersion,
  TemplateWarning,
  UpdateTemplateInput,
  ValidateTemplateInput,
} from "./contracts/templates";
import { TEMPLATE_PAGE_SIZE } from "./utils/templates";
import { developerRequest } from "@/features/integrations/developer.service";

export type {
  CreateTemplateInput,
  EmailTemplate,
  TemplateContent,
  TemplateListPage,
  TemplateRender,
  TemplateSummary,
  TemplateVariable,
  TemplateVersion,
  UpdateTemplateInput,
  ValidateTemplateInput,
} from "./contracts/templates";

const asString = (v: unknown): string => (typeof v === "string" ? v : "");
const asNullableString = (v: unknown): string | null =>
  typeof v === "string" && v.length > 0 ? v : null;
const asVersion = (v: unknown): number | null =>
  typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null;
const asStrings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
const isPresent = <T>(v: T | null): v is T => v !== null;

const base = (idOrAlias: string) =>
  `/emails/templates/${encodeURIComponent(idOrAlias)}`;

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
  return {
    subject: asString(obj.subject),
    html: asNullableString(obj.html),
    text: asNullableString(obj.text),
    variables: Array.isArray(obj.variables)
      ? obj.variables.map(normalizeVariable).filter(isPresent)
      : [],
  };
};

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
  };
};

const normalizeSummary = (raw: unknown): TemplateSummary | null => {
  const t = normalizeTemplate(raw);
  if (!t) return null;
  const { draft, ...rest } = t;
  return { ...rest, subject: draft.subject };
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
const rowsOf = (root: unknown): unknown[] =>
  Array.isArray(root)
    ? root
    : isJsonObject(root) && Array.isArray(root.data)
      ? root.data
      : [];

export const templatesService = {
  /** `GET /emails/templates`: one page, `?q=` matches name and alias. */
  async list(
    q: string,
    cursor: string | null,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<TemplateListPage> {
    const params = new URLSearchParams({ limit: String(TEMPLATE_PAGE_SIZE) });
    if (q.trim()) params.set("q", q.trim());
    if (cursor) params.set("cursor", cursor);
    const root = await developerRequest<unknown>(
      { method: "GET", url: `/emails/templates?${params.toString()}`, signal },
      orgId
    );
    const obj = isJsonObject(root) ? root : {};
    const nextCursor = asNullableString(obj.next_cursor);
    return {
      data: rowsOf(root).map(normalizeSummary).filter(isPresent),
      has_more: obj.has_more === true && nextCursor !== null,
      next_cursor: nextCursor,
    };
  },

  async get(
    idOrAlias: string,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<EmailTemplate> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: base(idOrAlias), signal },
      orgId
    );
    const t = normalizeTemplate(root);
    if (!t) throw new Error("The template came back empty.");
    return t;
  },

  async create(
    input: CreateTemplateInput,
    orgId?: string
  ): Promise<EmailTemplate> {
    const root = await developerRequest<unknown>(
      { method: "POST", url: "/emails/templates", data: input },
      orgId
    );
    const t = normalizeTemplate(root);
    if (!t) throw new Error("The new template came back empty.");
    return t;
  },

  /** Edits the draft only; published versions never change. */
  async update(
    idOrAlias: string,
    input: UpdateTemplateInput,
    orgId?: string
  ): Promise<EmailTemplate> {
    const root = await developerRequest<unknown>(
      { method: "PATCH", url: base(idOrAlias), data: input },
      orgId
    );
    const t = normalizeTemplate(root);
    if (!t) throw new Error("The saved template came back empty.");
    return t;
  },

  /** Freezes the draft as the next version and returns it. */
  async publish(idOrAlias: string, orgId?: string): Promise<TemplateVersion> {
    const root = await developerRequest<unknown>(
      { method: "POST", url: `${base(idOrAlias)}/publish` },
      orgId
    );
    const v = normalizeVersion(root);
    if (!v) throw new Error("The published version came back empty.");
    return v;
  },

  /** Every published version, newest first. */
  async versions(
    idOrAlias: string,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<TemplateVersion[]> {
    const root = await developerRequest<unknown>(
      { method: "GET", url: `${base(idOrAlias)}/versions`, signal },
      orgId
    );
    return rowsOf(root)
      .map(normalizeVersion)
      .filter(isPresent)
      .sort((a, b) => b.version - a.version);
  },

  /** A render preview. Sends nothing. */
  async validate(
    idOrAlias: string,
    input: ValidateTemplateInput,
    orgId?: string,
    signal?: AbortSignal
  ): Promise<TemplateRender> {
    const root = await developerRequest<unknown>(
      {
        method: "POST",
        url: `${base(idOrAlias)}/validate`,
        data: input,
        signal,
      },
      orgId
    );
    return normalizeRender(root);
  },

  /** Archives (a soft delete): versions stay readable for old sends. */
  async archive(idOrAlias: string, orgId?: string): Promise<void> {
    await developerRequest<unknown>(
      { method: "DELETE", url: base(idOrAlias) },
      orgId
    );
  },
};
