"use client";

import { ErrorPage } from "@/components/meta-components";

export interface ErrorPageComponentProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPageComponent({
  error,
  reset,
}: ErrorPageComponentProps) {
  return <ErrorPage error={error} reset={reset} />;
}
