"use client";

import SegmentError from "@/components/meta-components/segment-error";

export interface AutomationBuilderErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AutomationBuilderError({
  error,
  reset,
}: AutomationBuilderErrorProps) {
  return (
    <SegmentError title="Couldn't open this Loop" error={error} reset={reset} />
  );
}
