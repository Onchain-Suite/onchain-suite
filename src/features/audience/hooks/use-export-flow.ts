"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { usePersistedHistory } from "./use-persisted-history";
import {
  type AudienceExportJobStatus,
  type AudienceImportExportFormat,
  audienceQueries,
  audienceService,
} from "@/audience/audience.service";
import {
  EXPORT_HISTORY_KEY,
  JOB_POLL_MS,
} from "@/audience/constants/import-export";
import type {
  ExportHistoryItem,
  PendingExport,
} from "@/audience/types/import-export";
import { toExportStart } from "@/audience/utils/export-requests";
import { downloadBlob } from "@/audience/utils/import-export/download-blob";
import { toIsoNow } from "@/audience/utils/import-export/format";
import { mergeExportJobStatus } from "@/audience/utils/import-export/history";

/** Starting, polling, cancelling and downloading an audience export. */
export function useExportFlow() {
  const router = useRouter();
  const [exportJobId, setExportJobId] = useState<string | null>(null);
  const [pendingExport, setPendingExport] = useState<PendingExport | null>(
    null
  );
  const [exportHistory, setExportHistory] =
    usePersistedHistory<ExportHistoryItem>(EXPORT_HISTORY_KEY);

  const exportMutation = useMutation({
    mutationFn: async (format: AudienceImportExportFormat) => {
      const started = toExportStart(
        await audienceService.createExportJob({ format })
      );
      if (!started)
        throw new Error("Export job started but no jobId was returned");
      return { started, format };
    },
    onSuccess: ({ started, format }) => {
      // Over 10,000 contacts: held for a second admin, no job yet.
      if (started.kind === "pending") {
        setPendingExport({ estimatedRows: started.estimatedRows });
        toast.message("Export waiting for approval by another admin.");
        return;
      }
      const { jobId } = started;
      setPendingExport(null);
      setExportJobId(jobId);
      const entry: ExportHistoryItem = {
        jobId,
        format,
        createdAt: toIsoNow(),
        status: "queued",
      };
      setExportHistory((prev) =>
        [entry, ...prev.filter((x) => x.jobId !== jobId)].slice(0, 50)
      );
      toast.success(
        "Export started - we'll take you back to your audience. Your download will be ready there in a moment."
      );
      router.push(`/audience?export=${encodeURIComponent(jobId)}`);
    },
    onError: () =>
      toast.error("We couldn't start the export. Please try again."),
  });

  const exportStatusQuery = useQuery({
    ...audienceQueries.exportJob(exportJobId ?? ""),
    enabled: Boolean(exportJobId),
    refetchInterval: (q) => {
      const data = q.state.data as AudienceExportJobStatus | null | undefined;
      const state = String(data?.state ?? "");
      if (!data) return JOB_POLL_MS;
      if (state === "queued" || state === "processing") return JOB_POLL_MS;
      return false;
    },
  });

  const exportStatus = exportStatusQuery.data ?? null;

  useEffect(() => {
    if (!exportJobId || !exportStatus) return;
    setExportHistory((prev) =>
      prev.map((x) =>
        x.jobId === exportJobId ? mergeExportJobStatus(x, exportStatus) : x
      )
    );
  }, [exportJobId, exportStatus, setExportHistory]);

  const cancelExportMutation = useMutation({
    mutationFn: async () => {
      if (!exportJobId) return;
      await audienceService.cancelExportJob(exportJobId);
    },
    onSuccess: () => {
      if (exportJobId) {
        setExportHistory((prev) =>
          prev.map((x) =>
            x.jobId === exportJobId ? { ...x, status: "cancelled" } : x
          )
        );
      }
      toast.success("Export cancelled");
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to cancel export"),
  });

  const downloadExportMutation = useMutation({
    mutationFn: async () => {
      if (!exportJobId) throw new Error("Missing jobId");
      const blob = await audienceService.downloadExport(exportJobId);
      return blob;
    },
    onSuccess: (blob) => {
      const ext =
        (exportStatus?.format ?? "").toString().toLowerCase() === "json"
          ? "json"
          : "csv";
      downloadBlob(blob, `audience-export-${exportJobId ?? "job"}.${ext}`);
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to download export"),
  });

  return {
    exportJobId,
    exportStatus,
    pendingExport,
    exportHistory,
    setExportHistory,
    exportMutation,
    cancelExportMutation,
    downloadExportMutation,
  };
}

export type ExportFlow = ReturnType<typeof useExportFlow>;
