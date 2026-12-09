/*
 * The "From your app" snippets on the Triggers tab: a real `POST /emails`
 * call for a published template, and the SMTP settings. Pure. Only curl and
 * SMTP are shown: the SDK clients for transactional are not released yet.
 */

import type { EmailEnvironment, TemplateSummary } from "../contracts";
import { SMTP_RELAY } from "./settings";

export interface SnippetInput {
  baseUrl: string;
  mode: EmailEnvironment;
  /** Shown as `"from"`; a placeholder when no domain is verified. */
  from: string;
  template: Pick<TemplateSummary, "id" | "alias"> & {
    variables?: readonly { name: string }[];
  };
}

/** Placeholder values a reader can see are placeholders. */
const sample = (name: string) =>
  /email/i.test(name) ? "ada@example.com" : `<${name}>`;

/** `sk_test_…` in Test, `sk_live_…` in Live. Never a real key. */
export const keyPlaceholder = (mode: EmailEnvironment) =>
  mode === "test" ? "sk_test_…" : "sk_live_…";

export function curlSnippet({ baseUrl, mode, from, template }: SnippetInput) {
  const variables = Object.fromEntries(
    (template.variables ?? []).map((v) => [v.name, sample(v.name)])
  );
  const body = {
    from,
    to: "ada@example.com",
    template: {
      id: template.alias ?? template.id,
      ...(Object.keys(variables).length ? { variables } : {}),
    },
  };
  const json = JSON.stringify(body, null, 2).replace(/'/g, "'\\''");
  return [
    `curl -X POST ${baseUrl.replace(/\/$/, "")}/emails \\`,
    `  -H "Authorization: Bearer ${keyPlaceholder(mode)}" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Idempotency-Key: <a key unique to this email>" \\`,
    `  -d '${json}'`,
  ].join("\n");
}

/** The SMTP rows, with the key for this mode as the password. */
export function smtpRows(mode: EmailEnvironment): [string, string][] {
  return [
    ["Host", SMTP_RELAY.host],
    [
      "Port",
      SMTP_RELAY.ports.map((p) => `${p.port} (${p.security})`).join(" or "),
    ],
    ["Username", SMTP_RELAY.username],
    ["Password", `An API key (${keyPlaceholder(mode)})`],
  ];
}
