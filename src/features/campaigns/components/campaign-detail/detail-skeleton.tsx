export function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6" aria-hidden="true">
      <div className="h-8 w-64 animate-pulse rounded bg-card/60" />
      <div className="h-28 animate-pulse rounded-2xl border border-border bg-card/60" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/60" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card/60" />
      </div>
    </div>
  );
}
