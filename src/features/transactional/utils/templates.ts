import type {
  TemplateContent,
  TemplateVariable,
  UpdateTemplateInput,
} from "../contracts";
import type { EmailApiFailure } from "./email-log";

/* Pure rules behind the template list and editor. */

/** Query keys, scoped to the workspace so a switch never shows another's. */
export const templateKeys = {
  all: (orgId: string | null) => ["emails-api", "templates", orgId] as const,
  list: (orgId: string | null, q: string) =>
    ["emails-api", "templates", orgId, "list", { q }] as const,
  detail: (orgId: string | null, idOrAlias: string | null) =>
    ["emails-api", "templates", orgId, "detail", idOrAlias] as const,
  versions: (orgId: string | null, idOrAlias: string | null) =>
    ["emails-api", "templates", orgId, "versions", idOrAlias] as const,
  render: (
    orgId: string | null,
    idOrAlias: string | null,
    revision: string,
    version: number | null,
    variables: Record<string, string>
  ) =>
    [
      "emails-api",
      "templates",
      orgId,
      "render",
      idOrAlias,
      { revision, version, variables },
    ] as const,
};

export const TEMPLATE_PAGE_SIZE = 50;

/** Aliases are `[a-z0-9-_]{1,64}` and unique per workspace (the API checks that). */
export const ALIAS_PATTERN = /^[a-z0-9_-]{1,64}$/;

export const isValidAlias = (alias: string): boolean =>
  ALIAS_PATTERN.test(alias);

/** "Welcome email (v2)" → "welcome-email-v2": a starting alias from a name. */
export function suggestAlias(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/, "");
}

/** A variable name the merge-tag engine reads as one: `order_id`, `firstName`. */
export const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;

/**
 * `{{ name }}`, `{{ name|title }}`, `{{ order.total | default:"0" }}`. The
 * root before any dot is the variable a send passes. `{% … %}` tags are logic,
 * not variables, and are skipped.
 */
const TAG =
  /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)(?:\.[A-Za-z0-9_.]*)?\s*(?:\|[^}]*)?\}\}/g;

/** Every variable the subject, HTML and text use, in order of first use. */
export function usedVariables(
  content: Pick<TemplateContent, "subject" | "html" | "text">
): string[] {
  const seen = new Set<string>();
  for (const part of [content.subject, content.html, content.text]) {
    if (!part) continue;
    for (const m of part.matchAll(TAG)) seen.add(m[1]);
  }
  return [...seen];
}

/**
 * The declared list with every used-but-undeclared variable added (optional,
 * no default). Declared ones keep their settings and order; nothing is
 * removed, since a variable may be used only by a later edit.
 */
export function syncVariables(
  declared: TemplateVariable[],
  used: string[]
): TemplateVariable[] {
  const names = new Set(declared.map((v) => v.name));
  const added = used
    .filter((n) => !names.has(n))
    .map((name) => ({ name, required: false, default: null }));
  return added.length ? [...declared, ...added] : declared;
}

/** Used in the content but not declared: they render empty unless passed. */
export const undeclaredVariables = (
  declared: TemplateVariable[],
  used: string[]
): string[] => {
  const names = new Set(declared.map((v) => v.name));
  return used.filter((n) => !names.has(n));
};

export interface DraftFields extends TemplateContent {
  name: string;
  alias: string;
}

/** What is wrong with a draft before it is saved, by field. Empty when fine. */
export function draftErrors(
  draft: DraftFields
): Partial<
  Record<"name" | "alias" | "subject" | "body" | "variables", string>
> {
  const errors: Partial<
    Record<"name" | "alias" | "subject" | "body" | "variables", string>
  > = {};
  if (!draft.name.trim()) errors.name = "Give the template a name.";
  if (draft.alias && !isValidAlias(draft.alias)) {
    errors.alias =
      "Use 1-64 lowercase letters, digits, hyphens or underscores.";
  }
  if (!draft.subject.trim()) errors.subject = "A subject is required.";
  if (!draft.html?.trim() && !draft.text?.trim()) {
    errors.body = "Add HTML, plain text, or both.";
  }
  const names = draft.variables.map((v) => v.name);
  const bad = names.find((n) => !VARIABLE_NAME.test(n));
  if (bad !== undefined) {
    errors.variables = `"${bad || "(empty)"}" isn't a variable name. Start with a letter or _, then letters, digits or _.`;
  } else if (new Set(names).size !== names.length) {
    errors.variables = "Each variable can be listed once.";
  }
  return errors;
}

/** The draft as `PATCH /emails/templates/:idOrAlias`. Blank parts are sent as blank. */
export function toUpdateInput(draft: DraftFields): UpdateTemplateInput {
  return {
    name: draft.name.trim(),
    ...(draft.alias ? { alias: draft.alias } : {}),
    subject: draft.subject,
    html: draft.html ?? "",
    text: draft.text ?? "",
    variables: draft.variables.map((v) => ({
      name: v.name,
      required: v.required,
      ...(v.default !== null && v.default !== "" ? { default: v.default } : {}),
    })),
  };
}

const sameVariables = (a: TemplateVariable[], b: TemplateVariable[]) =>
  a.length === b.length &&
  a.every(
    (v, i) =>
      v.name === b[i].name &&
      v.required === b[i].required &&
      (v.default ?? "") === (b[i].default ?? "")
  );

/**
 * Whether the draft differs from the latest published version, i.e. whether
 * publishing would make a new version worth having. No version yet: true.
 */
export function hasUnpublishedChanges(
  draft: TemplateContent,
  latest: TemplateContent | null
): boolean {
  if (!latest) return true;
  return (
    draft.subject !== latest.subject ||
    (draft.html ?? "") !== (latest.html ?? "") ||
    (draft.text ?? "") !== (latest.text ?? "") ||
    !sameVariables(draft.variables, latest.variables)
  );
}

/**
 * The preview's variable values: only what the person typed. Blank inputs are
 * left out so the backend applies each variable's default, as a send would.
 */
export function previewVariables(
  values: Record<string, string>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(values).sort()) {
    if (values[key] !== "") out[key] = values[key];
  }
  return out;
}

export interface TemplateErrorCopyResult {
  title: string;
  body: string;
}

/** What to tell someone when a template call failed. */
export function templateErrorCopy(
  err: EmailApiFailure | null | undefined
): TemplateErrorCopyResult {
  const code = err?.code;
  if (code === "TEMPLATE_NOT_FOUND" || err?.status === 404) {
    return {
      title: "Template not found",
      body: "It isn't in this workspace, or it was archived.",
    };
  }
  if (code === "TEMPLATE_ALIAS_TAKEN" || err?.status === 409) {
    return {
      title: "That alias is taken",
      body: "Another template in this workspace already uses it. Pick another.",
    };
  }
  if (code === "VALIDATION_FAILED" || err?.status === 422) {
    const field =
      typeof err?.details?.field === "string" ? err.details.field : null;
    return {
      title: "Check the template",
      body: field
        ? `The ${field.replace(/_/g, " ")} isn't valid. ${err?.message ?? ""}`.trim()
        : (err?.message ?? "Something in the template isn't valid."),
    };
  }
  if (err?.status === 401 || err?.status === 403) {
    return {
      title: "No access",
      body: "You can't change templates in this workspace from here. Ask an owner or admin.",
    };
  }
  return {
    title: "Something went wrong",
    body: "Couldn't reach templates. Try again in a moment.",
  };
}
