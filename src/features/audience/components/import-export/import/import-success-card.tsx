import Link from "next/link";
import { memo, useMemo } from "react";

import { formatCount } from "@/utils/number-format";

import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
} from "@/audience/components/import-export/icons";
import { ImportWarningsPanel } from "@/audience/components/import-export/import/import-warnings-panel";
import type {
  ImportResultSummary,
  ResultTone,
} from "@/audience/types/import-export";
import {
  buildResultTiles,
  importHasIssues,
  sumKnown,
} from "@/audience/utils/import-export/import-result";

const TONE_CLASS: Record<ResultTone, string> = {
  default: "text-foreground",
  good: "text-success",
  warn: "text-warning",
  muted: "text-muted-foreground",
  danger: "text-error",
};

const SECONDARY_BUTTON =
  "rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted";

interface ImportSuccessCardProps {
  result: ImportResultSummary;
  hasJob: boolean;
  onImportMore: () => void;
  onDownloadRejected: () => void;
  onDownloadSuppressed: () => void;
  onDownloadErrors: () => void;
  rejectedPending: boolean;
  suppressedPending: boolean;
  errorsPending: boolean;
}

/** Outcome of a finished import: counts, review notes and report downloads. */
export const ImportSuccessCard = memo(function ImportSuccessCard({
  result: r,
  hasJob,
  onImportMore,
  onDownloadRejected,
  onDownloadSuppressed,
  onDownloadErrors,
  rejectedPending,
  suppressedPending,
  errorsPending,
}: ImportSuccessCardProps) {
  const imported = sumKnown(r.created, r.updated);
  const undeliverable = r.undeliverable ?? 0;
  const alreadySuppressed = r.alreadySuppressed ?? 0;
  const warningCount = r.warnings.length;
  const { quarantined } = r;
  const hasIssues = importHasIssues(r);
  const tiles = useMemo(() => buildResultTiles(r), [r]);

  return (
    <div className="mx-auto w-full max-w-2xl py-10">
      <div className="rounded-2xl border border-border bg-card p-8">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              hasIssues
                ? "bg-warning-bg text-warning"
                : "bg-success-bg text-success"
            }`}
          >
            {hasIssues ? (
              <ExclamationCircleIcon className="h-6 w-6" aria-hidden="true" />
            ) : (
              <CheckCircleIcon className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-foreground">
              {hasIssues
                ? "Import complete, with items to review"
                : "Import complete"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatCount(imported)} contact
              {imported === 1 ? "" : "s"} added from {formatCount(r.processed)}{" "}
              row
              {r.processed === 1 ? "" : "s"}.
              {!hasIssues && r.verified !== null
                ? " Every address checked out - nothing to review."
                : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {tiles.map((t) => (
            <div
              key={t.label}
              className="rounded-xl border border-border bg-background/40 p-4"
            >
              <div
                className={`text-2xl font-semibold tabular-nums ${TONE_CLASS[t.tone]}`}
              >
                {formatCount(t.value)}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {t.label}
              </div>
            </div>
          ))}
        </div>

        {r.capReached || (quarantined ?? 0) > 0 ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-bg p-3 text-xs text-warning">
            <InformationCircleIcon
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              {(quarantined ?? 0) > 0
                ? `${formatCount(quarantined)} row${
                    quarantined === 1 ? "" : "s"
                  } were stored but are held unmailable over your plan's contact limit. `
                : "Some rows exceeded your plan's contact limit and were held, unmailable, rather than dropped. "}
              Raise your plan capacity to release them.
            </p>
          </div>
        ) : null}

        {warningCount > 0 ? (
          <ImportWarningsPanel warnings={r.warnings} />
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={onImportMore} className={SECONDARY_BUTTON}>
            Import more
          </button>
          {hasJob && (r.rejectedListAvailable || undeliverable > 0) ? (
            <button
              onClick={onDownloadRejected}
              disabled={rejectedPending}
              className={`${SECONDARY_BUTTON} disabled:opacity-50`}
            >
              Download bad emails
            </button>
          ) : null}
          {hasJob && (r.suppressedListAvailable || alreadySuppressed > 0) ? (
            <button
              onClick={onDownloadSuppressed}
              disabled={suppressedPending}
              className={`${SECONDARY_BUTTON} disabled:opacity-50`}
            >
              Download already-suppressed
            </button>
          ) : null}
          {hasJob && (r.failed ?? 0) > 0 ? (
            <button
              onClick={onDownloadErrors}
              disabled={errorsPending}
              className={`${SECONDARY_BUTTON} disabled:opacity-50`}
            >
              Download error report
            </button>
          ) : null}
          <Link
            href="/audience"
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            View audience
          </Link>
        </div>
      </div>
    </div>
  );
});
