export function PreviewEmpty() {
  return (
    <div className="flex h-[560px] sm:h-[720px] items-center justify-center bg-card p-6 text-center">
      <div className="max-w-md space-y-2">
        <div className="text-sm font-medium text-foreground">
          No preview available yet
        </div>
        <div className="text-sm text-muted-foreground">
          Pick a template on the Message step (or design one in the editor) to
          see it here.
        </div>
      </div>
    </div>
  );
}
