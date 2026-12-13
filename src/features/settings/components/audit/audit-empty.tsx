export function AuditEmpty() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
      <p className="text-sm font-medium text-foreground">
        No activity recorded yet
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Changes to the team, settings and access will show up here as they
        happen.
      </p>
    </div>
  );
}
