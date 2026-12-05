"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";

import {
  type AudienceImportJobStatus,
  audienceQueries,
  audienceService,
} from "@/audience/audience.service";
import { JOB_POLL_MS } from "@/audience/constants/import-export";
import type {
  ImportFailure,
  ImportHistoryItem,
  ImportResultSummary,
  ImportStep,
} from "@/audience/types/import-export";
import { downloadBlob } from "@/audience/utils/import-export/download-blob";
import { mergeImportJobStatus } from "@/audience/utils/import-export/history";
import {
  buildImportResult,
  importFailureFromStatus,
  importSummaryParts,
} from "@/audience/utils/import-export/import-result";

interface UseImportProgressArgs {
  setImportHistory: Dispatch<SetStateAction<ImportHistoryItem[]>>;
}

interface BlobDownloadOptions {
  importJobId: string | null;
  download: (jobId: string) => Promise<Blob>;
  fileLabel: string;
  failureMessage: string;
}

/** Downloads one of a job's report files (errors, bad emails, suppressed). */
function useJobReportDownload({
  importJobId,
  download,
  fileLabel,
  failureMessage,
}: BlobDownloadOptions) {
  return useMutation({
    mutationFn: async () => {
      if (!importJobId) throw new Error("Missing jobId");
      return download(importJobId);
    },
    onSuccess: (blob) => {
      downloadBlob(
        blob,
        `audience-import-${fileLabel}-${importJobId ?? "job"}.csv`
      );
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : failureMessage),
  });
}

/**
 * The running import: wizard step, job id, the polled status (1.5s while
 * queued or processing), the completed/failed outcome, and report downloads.
 */
export function useImportProgress({ setImportHistory }: UseImportProgressArgs) {
  const [importStep, setImportStep] = useState<ImportStep>("upload");
  const [importJobId, setImportJobId] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResultSummary | null>(
    null
  );
  const [importFailure, setImportFailure] = useState<ImportFailure | null>(
    null
  );

  const importStatusQuery = useQuery({
    ...audienceQueries.importJob(importJobId ?? ""),
    enabled: Boolean(importJobId),
    refetchInterval: (q) => {
      const data = q.state.data as AudienceImportJobStatus | null | undefined;
      const state = String(data?.state ?? "");
      if (!data) return JOB_POLL_MS;
      if (state === "queued" || state === "processing") return JOB_POLL_MS;
      return false;
    },
  });

  const importStatus = importStatusQuery.data ?? null;

  useEffect(() => {
    if (!importJobId || !importStatus) return;
    setImportHistory((prev) =>
      prev.map((x) =>
        x.jobId === importJobId ? mergeImportJobStatus(x, importStatus) : x
      )
    );
  }, [importJobId, importStatus, setImportHistory]);

  const downloadImportErrorsMutation = useJobReportDownload({
    importJobId,
    download: (id) => audienceService.downloadImportErrors(id),
    fileLabel: "errors",
    failureMessage: "Failed to download errors",
  });

  // The verifier's auto-suppressed / rejected bad addresses (email,reason CSV).
  const downloadImportRejectedMutation = useJobReportDownload({
    importJobId,
    download: (id) => audienceService.downloadImportRejected(id),
    fileLabel: "bad-emails",
    failureMessage: "Failed to download bad emails",
  });

  const downloadImportSuppressedMutation = useJobReportDownload({
    importJobId,
    download: (id) => audienceService.downloadImportSuppressed(id),
    fileLabel: "already-suppressed",
    failureMessage: "Failed to download already-suppressed emails",
  });

  // `mutate` is stable; the mutation objects are not (they change with each
  // download's state). Depending on the objects re-ran this effect when a
  // download was clicked, re-toasting "Import finished" and resetting the
  // result.
  const { mutate: downloadErrors } = downloadImportErrorsMutation;
  const { mutate: downloadRejected } = downloadImportRejectedMutation;

  useEffect(() => {
    if (!importStatus) return;
    const state = String(importStatus.state ?? "");
    if (state === "completed") {
      const result = buildImportResult(importStatus);
      setImportResult(result);
      setImportFailure(null);
      setImportStep("complete");

      // One summary toast for the whole import (not one per contact).
      // Offer the most relevant download: the auto-suppressed/rejected bad
      // addresses if the verifier produced a list, otherwise the error report.
      const action = result.rejectedListAvailable
        ? {
            label: "Download bad emails",
            onClick: () => downloadRejected(),
          }
        : (result.failed ?? 0) > 0
          ? {
              label: "Download errors",
              onClick: () => downloadErrors(),
            }
          : undefined;

      toast.success(
        `Import finished: ${importSummaryParts(result).join(" · ")}.`,
        { action }
      );
      return;
    }
    if (state === "failed") {
      const failure = importFailureFromStatus(importStatus);
      setImportFailure(failure);
      setImportResult(null);
      setImportStep("complete");
      toast.error(failure.message);
    }
  }, [importStatus, downloadErrors, downloadRejected]);

  const resetProgress = useCallback(() => {
    setImportStep("upload");
    setImportResult(null);
    setImportFailure(null);
    setImportJobId(null);
  }, []);

  return {
    importStep,
    setImportStep,
    importJobId,
    setImportJobId,
    importResult,
    importFailure,
    resetProgress,
    downloadImportErrorsMutation,
    downloadImportRejectedMutation,
    downloadImportSuppressedMutation,
  };
}

export type ImportProgress = ReturnType<typeof useImportProgress>;
