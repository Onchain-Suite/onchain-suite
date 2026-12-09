"use client";

import { Button } from "@/components/ui/button";

interface BootstrapNoticeProps {
  bootstrapError: string | null;
  onRetry: () => void;
}

/**
 * Why the draft could not be created, with a retry. Renders nothing otherwise:
 * a new campaign has no draft until the user's first change or Continue, and
 * that is the normal state, not one to announce.
 */
export function BootstrapNotice({
  bootstrapError,
  onRetry,
}: BootstrapNoticeProps) {
  if (!bootstrapError) return null;
  return (
    <div className="border-b border-border p-6 md:p-8 lg:p-10">
      <div className="text-sm text-muted-foreground">{bootstrapError}</div>
      <div className="mt-4">
        <Button type="button" onClick={onRetry} className="rounded-xl">
          Retry
        </Button>
      </div>
    </div>
  );
}
