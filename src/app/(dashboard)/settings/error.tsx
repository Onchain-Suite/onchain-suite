"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface SettingsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SettingsError({ error, reset }: SettingsErrorProps) {
  return (
    <SegmentError
      title="Couldn't load your settings"
      error={error}
      reset={reset}
    />
  );
}
