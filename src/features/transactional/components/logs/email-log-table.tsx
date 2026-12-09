"use client";

import { memo } from "react";

import { formatDateTime, formatRelativeTime } from "@/lib/date";

import { ToneBadge } from "@/integrations/client";
import type { EmailSummary } from "@/transactional/contracts";
import { emailStatusBadge } from "@/transactional/utils/email-log";
import { originLabel, templateLabel } from "@/transactional/utils/email-origin";

/* Status, subject, template, sent by, recipients, time. */
const COLUMNS =
  "[grid-template-columns:128px_minmax(160px,2fr)_minmax(120px,1.1fr)_minmax(120px,1.1fr)_88px_150px]";
const HEAD = `sticky top-0 z-[1] grid ${COLUMNS} items-center gap-3.5 border-b border-line-subtle bg-sunken px-4 py-2.5 text-[11px] font-semibold tracking-[0.3px] text-ink-tertiary uppercase`;
const ROW = `grid w-full ${COLUMNS} items-center gap-3.5 border-b border-line-subtle px-4 py-3 text-left text-[13px] text-ink-secondary transition-colors hover:bg-tint-hover focus-visible:bg-tint-hover focus-visible:outline-none`;

/** A scheduled email shows when it goes; anything else when it was made. */
function When({ email }: { email: EmailSummary }) {
  if (email.status === "scheduled" && email.scheduled_at) {
    return (
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] text-ink-tertiary">Sends</span>
        <span className="text-foreground">
          {formatDateTime(email.scheduled_at)}
        </span>
      </span>
    );
  }
  return (
    <span title={formatDateTime(email.created_at)}>
      {formatRelativeTime(email.created_at)}
    </span>
  );
}

interface EmailRowProps {
  email: EmailSummary;
  names: ReadonlyMap<string, string>;
  onOpen: (id: string) => void;
}

const EmailRow = memo(function EmailRow({
  email,
  names,
  onOpen,
}: EmailRowProps) {
  const status = emailStatusBadge(email.status);
  const n = email.recipient_count;
  return (
    <button type="button" className={ROW} onClick={() => onOpen(email.id)}>
      <span>
        <ToneBadge tone={status.tone} dot>
          {status.label}
        </ToneBadge>
      </span>
      <span className="truncate font-medium text-foreground">
        {email.subject || "(no subject)"}
      </span>
      <span className="truncate">{templateLabel(email, names) || "None"}</span>
      <span className="truncate">{originLabel(email)}</span>
      <span className="tabular-nums">
        {n} {n === 1 ? "recipient" : "recipients"}
      </span>
      <When email={email} />
    </button>
  );
});

export interface EmailLogTableProps {
  emails: EmailSummary[];
  /** Template id to name, for the Template column. */
  names: ReadonlyMap<string, string>;
  onOpen: (id: string) => void;
  footer?: React.ReactNode;
}

/**
 * The log as a table that scrolls inside its own box from md up, header
 * held. Narrower, it scrolls sideways rather than squeezing six columns.
 * Each row opens the email.
 */
export function EmailLogTable({
  emails,
  names,
  onOpen,
  footer,
}: EmailLogTableProps) {
  return (
    <div className="min-h-0 flex-1 overflow-x-auto rounded-xl border border-line-subtle bg-card md:overflow-y-auto">
      <div className="min-w-[760px]">
        <div className={HEAD}>
          <span>Status</span>
          <span>Subject</span>
          <span>Template</span>
          <span>Sent by</span>
          <span>To</span>
          <span>When</span>
        </div>
        <ul className="[&>li:last-child>button]:border-0">
          {emails.map((e) => (
            <li key={e.id}>
              <EmailRow email={e} names={names} onOpen={onOpen} />
            </li>
          ))}
        </ul>
        {footer}
      </div>
    </div>
  );
}
