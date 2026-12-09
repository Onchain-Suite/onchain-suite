/*
 * Where a logged email came from, for the Message log's Template and Trigger
 * columns and its CSV export. Pure. The origin is read from the tags the
 * backend stamps (`kind=template_test`, `kind=otp`, `kind=chain_trigger`);
 * anything else was sent by the caller's own API or SMTP request.
 */

import type { EmailSummary } from "../contracts";

const tag = (e: Pick<EmailSummary, "tags">, name: string) =>
  e.tags.find((t) => t.name === name)?.value ?? null;

/** "Test from the editor", "Login code", "Deposit on Vault", "API or SMTP". */
export function originLabel(e: Pick<EmailSummary, "tags">): string {
  switch (tag(e, "kind")) {
    case "template_test":
      return "Test from the editor";
    case "otp":
      return "Login code";
    case "chain_trigger": {
      const event = tag(e, "event");
      const contract = tag(e, "contract");
      if (event && contract) return `${event} on ${contract}`;
      return event ?? "Chain trigger";
    }
    default:
      return "API or SMTP";
  }
}

/** "Receipt · v3", the bare id when the name is unknown, "" with no template. */
export function templateLabel(
  e: Pick<EmailSummary, "template_id" | "template_version">,
  names: ReadonlyMap<string, string>
): string {
  if (!e.template_id) return "";
  const name = names.get(e.template_id) ?? e.template_id;
  return e.template_version ? `${name} · v${e.template_version}` : name;
}

const cell = (v: string | number) => {
  const s = String(v);
  // Quote anything a spreadsheet could split or read as a formula.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** The loaded rows as CSV, in the order shown. */
export function emailsToCsv(
  emails: readonly EmailSummary[],
  names: ReadonlyMap<string, string>
): string {
  const head = [
    "id",
    "status",
    "environment",
    "subject",
    "from",
    "recipients",
    "template",
    "sent_by",
    "created_at",
    "scheduled_at",
  ];
  const rows = emails.map((e) =>
    [
      e.id,
      e.status,
      e.environment,
      e.subject,
      e.from,
      e.recipient_count,
      templateLabel(e, names),
      originLabel(e),
      e.created_at,
      e.scheduled_at ?? "",
    ]
      .map(cell)
      .join(",")
  );
  return [head.join(","), ...rows].join("\n");
}
