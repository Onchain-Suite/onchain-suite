"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface NewAutomationErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function NewAutomationError({
  error,
  reset,
}: NewAutomationErrorProps) {
  return (
    <SegmentError
      title="Couldn't open the new Loop"
      error={error}
      reset={reset}
    />
  );
}
