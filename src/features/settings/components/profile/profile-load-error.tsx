"use client";

import { Button } from "@/components/ui/button";

interface ProfileLoadErrorProps {
  message: string;
  onRetry: () => void;
}

/** The "couldn't load the live profile" panel with a Retry action. */
const ProfileLoadError = ({ message, onRetry }: ProfileLoadErrorProps) => (
  <div className="space-y-3">
    <div className="rounded-2xl border border-dashed border-border/60 bg-card p-6 text-sm text-muted-foreground">
      {message}
    </div>
    <div className="flex justify-end">
      <Button variant="outline" onClick={onRetry}>
        Retry
      </Button>
    </div>
  </div>
);

export default ProfileLoadError;
