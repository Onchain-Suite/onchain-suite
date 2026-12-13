"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface SettingsIntegrationsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SettingsIntegrationsError({
  error,
  reset,
}: SettingsIntegrationsErrorProps) {
  return (
    <SegmentError
      title="Couldn't load your integrations settings"
      error={error}
      reset={reset}
    />
  );
}
