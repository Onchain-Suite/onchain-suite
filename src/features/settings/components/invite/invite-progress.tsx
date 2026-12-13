interface InviteProgressProps {
  accepting: boolean;
}

export function InviteProgress({ accepting }: InviteProgressProps) {
  return (
    <>
      <div
        aria-hidden="true"
        className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary"
      />
      <h1 className="text-lg font-semibold text-foreground">
        {accepting ? "Accepting your invitation…" : "Checking your session…"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This should only take a moment.
      </p>
    </>
  );
}
