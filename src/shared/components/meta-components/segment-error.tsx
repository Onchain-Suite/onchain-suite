"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

export interface SegmentErrorProps {
  /** What failed, e.g. "Couldn't load your Loops". */
  title: string;
  error?: Error & { digest?: string };
  reset: () => void;
}

/**
 * The error boundary body for one dashboard route segment. It renders inside
 * the dashboard shell (unlike the full-screen app error page), so the sidebar
 * and header stay usable while the segment recovers.
 */
export default function SegmentError({
  title,
  error,
  reset,
}: SegmentErrorProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-24 text-center"
    >
      <Icon icon={Alert02Icon} className="size-8 text-muted-foreground/60" />
      <h2 className="mt-3 text-sm font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Something went wrong while loading this page. Try again, and if it keeps
        happening, contact support.
      </p>
      {error?.digest ? (
        <p className="mt-3 rounded-lg border border-border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
          Error ID: {error.digest}
        </p>
      ) : null}
      <Button className="mt-5 rounded-xl" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
