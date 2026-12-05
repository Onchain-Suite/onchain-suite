import Link from "next/link";
import { memo } from "react";

import { ExclamationCircleIcon } from "@/audience/components/import-export/icons";

interface ImportFailureCardProps {
  message: string;
  onRetry: () => void;
}

/** A job ended in `failed`: show the backend's customer-facing sentence. */
export const ImportFailureCard = memo(function ImportFailureCard({
  message,
  onRetry,
}: ImportFailureCardProps) {
  return (
    <div className="mx-auto w-full max-w-2xl py-10">
      <div className="rounded-2xl border border-error/30 bg-card p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-error-bg text-error">
            <ExclamationCircleIcon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-foreground">
              Import failed
            </h2>
            {/* Backend writes a customer-facing sentence; render verbatim. */}
            <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={onRetry}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <Link
            href="/audience"
            className="rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Back to audience
          </Link>
        </div>
      </div>
    </div>
  );
});
