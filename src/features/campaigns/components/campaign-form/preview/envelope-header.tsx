interface EnvelopeHeaderProps {
  senderName: string | undefined;
  senderEmail: string | undefined;
  recipientLabel: string;
  subject: string | undefined;
}

/** Envelope header - mirrors what lands in the inbox. */
export function EnvelopeHeader({
  senderName,
  senderEmail,
  recipientLabel,
  subject,
}: EnvelopeHeaderProps) {
  const email = (senderEmail ?? "").trim();
  return (
    <dl className="mt-3 space-y-1 rounded-xl border border-border bg-muted/30 p-3 text-xs">
      <div className="flex gap-2">
        <dt className="w-14 shrink-0 text-muted-foreground">From</dt>
        <dd className="min-w-0 truncate text-foreground">
          {senderName ? `${senderName} ` : ""}
          {email ? `<${email}>` : "-"}
        </dd>
      </div>
      <div className="flex gap-2">
        <dt className="w-14 shrink-0 text-muted-foreground">To</dt>
        <dd className="min-w-0 truncate text-foreground">{recipientLabel}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="w-14 shrink-0 text-muted-foreground">Subject</dt>
        <dd className="min-w-0 truncate font-medium text-foreground">
          {subject?.length ? subject : "No subject"}
        </dd>
      </div>
    </dl>
  );
}
