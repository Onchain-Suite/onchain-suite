export interface NotAvailableProps {
  name: string;
}

/** A route this server does not have yet: quiet, not an error, so it is a
 *  status and never an alert. */
export function NotAvailable({ name }: NotAvailableProps) {
  return (
    <p
      role="status"
      className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-muted-foreground"
    >
      Not available yet. {name} is still being switched on for your workspace.
      Check back soon.
    </p>
  );
}
