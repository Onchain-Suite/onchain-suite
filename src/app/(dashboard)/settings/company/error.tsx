"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface SettingsCompanyErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SettingsCompanyError({
  error,
  reset,
}: SettingsCompanyErrorProps) {
  return (
    <SegmentError
      title="Couldn't load your company settings"
      error={error}
      reset={reset}
    />
  );
}
