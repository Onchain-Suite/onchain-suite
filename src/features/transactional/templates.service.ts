"use client";

/**
 * Transactional email templates (`/emails/templates`): a draft you edit, and
 * frozen versions that sends name. Contract: the "Full transactional email on
 * staging" brief, NEW 1 (2 Dec 2026). Reached with the dashboard session and
 * `x-org-id`, like the email log.
 * Responses are read by `utils/template-wire.ts`.
 */
import { isJsonObject } from "@/lib/utils";

import type {
  CreateTemplateInput,
  EmailTemplate,
  SendTemplateTestInput,
  TemplateListPage,
  TemplateRender,
  TemplateVersion,
  UpdateTemplateInput,
  ValidateTemplateInput,
} from "./contracts";
import {
  asNullableString,
  asString,
  isPresent,
  normalizeRender,
  normalizeSummary,
  normalizeTemplate,
  normalizeVersion,
  rowsOf,
} from "./utils/template-wire";
import { TEMPLATE_PAGE_SIZE } from "./utils/templates";
import { developerRequest } from "@/integrations";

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

const base = (idOrAlias: string) =>
  `/emails/templates/${encodeURIComponent(idOrAlias)}`;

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
  /**
   * One test email of the draft (or `version`) to a workspace member. The
   * backend refuses anyone else with `422 TEST_RECIPIENT_NOT_MEMBER`.
   */
  async sendTest(
    idOrAlias: string,
    input: SendTemplateTestInput,
    orgId?: string
  ): Promise<{ id: string }> {
    const root = await developerRequest<unknown>(
      { method: "POST", url: `${base(idOrAlias)}/test`, data: input },
      orgId
    );
    return { id: isJsonObject(root) ? asString(root.id) : "" };
  },

  async archive(idOrAlias: string, orgId?: string): Promise<void> {
    await developerRequest<unknown>(
      { method: "DELETE", url: base(idOrAlias) },
      orgId
    );
  },
};
