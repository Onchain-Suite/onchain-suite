/** Skeleton while the rendered email loads. */
export function PreviewLoading() {
  return (
    <div
      className="flex h-[560px] sm:h-[720px] animate-pulse flex-col gap-3 bg-card p-6"
      aria-hidden="true"
    >
      <div className="h-6 w-1/3 rounded-md bg-muted" />
      <div className="h-40 rounded-md bg-muted" />
      <div className="h-4 w-2/3 rounded-md bg-muted" />
      <div className="h-4 w-1/2 rounded-md bg-muted" />
      <div className="flex-1 rounded-md bg-muted" />
    </div>
  );
}
