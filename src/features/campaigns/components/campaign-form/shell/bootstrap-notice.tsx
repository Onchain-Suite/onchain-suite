"use client";

import { Button } from "@/components/ui/button";

interface BootstrapNoticeProps {
  bootstrapError: string | null;
  onRetry: () => void;
}

/** Shown while the draft is being created, or why it could not be. */
export function BootstrapNotice({
  bootstrapError,
  onRetry,
}: BootstrapNoticeProps) {
  return (
    <div className="border-b border-border p-6 md:p-8 lg:p-10">
      <div className="text-sm text-muted-foreground">
        {bootstrapError ?? "Creating campaign draft…"}
      </div>
      {bootstrapError && (
        <div className="mt-4">
          <Button type="button" onClick={onRetry} className="rounded-xl">
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
