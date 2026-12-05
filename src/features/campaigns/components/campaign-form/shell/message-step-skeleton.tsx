/** Placeholder while a saved draft hydrates, so the wrong composer never
 *  flashes. */
export function MessageStepSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading message" className="space-y-4">
      <div className="h-6 w-44 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 animate-pulse rounded-xl bg-muted" />
        <div className="h-20 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
