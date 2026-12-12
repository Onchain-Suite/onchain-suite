"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface AutomationsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AutomationsError({
  error,
  reset,
}: AutomationsErrorProps) {
  return (
    <SegmentError
      title="Couldn't load your Loops"
      error={error}
      reset={reset}
    />
  );
}
