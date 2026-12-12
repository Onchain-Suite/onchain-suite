"use client";

import { Button } from "@/components/ui/button";

interface PasskeysLoadErrorProps {
  onRetry: () => void;
}

const PasskeysLoadError = ({ onRetry }: PasskeysLoadErrorProps) => (
  <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
    <p className="text-sm text-muted-foreground">
      Couldn&apos;t load your passkeys - check your connection and retry.
    </p>
    <Button variant="outline" size="sm" className="shrink-0" onClick={onRetry}>
      Retry
    </Button>
  </div>
);

export default PasskeysLoadError;
