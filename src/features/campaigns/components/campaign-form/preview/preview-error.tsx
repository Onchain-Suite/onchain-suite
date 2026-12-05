"use client";

import { Button } from "@/components/ui/button";

interface PreviewErrorProps {
  message: string;
  onRetry: () => void;
}

export function PreviewError({ message, onRetry }: PreviewErrorProps) {
  return (
    <div className="flex h-[560px] sm:h-[720px] items-center justify-center bg-card p-6 text-center">
      <div className="max-w-md space-y-3">
        <div className="text-sm font-medium text-foreground">
          Preview unavailable
        </div>
        <div className="text-sm text-muted-foreground">{message}</div>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl"
          onClick={onRetry}
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
