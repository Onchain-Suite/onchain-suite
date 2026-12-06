"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { audienceKeys } from "../audience.queries";
import { audienceQueries, audienceService } from "../audience.service";
import { JOB_POLL_INTERVAL_MS } from "../constants/audience-page";
import { finiteNumber, isJobPolling } from "../utils/audience-page-totals";

/**
 * Live progress for an import/export started on the import page, which
 * redirects here with `?import=<jobId>` / `?export=<jobId>` (the job outlives
 * that page's local state). Both ids are read once after mount and then
 * stripped from the URL so a refresh doesn't re-arm a finished job.
 */
export function useAudiencePageJobs(organizationId: string | null) {
  const queryClient = useQueryClient();
  const [importJobId, setImportJobId] = useState<string | null>(null);
  const [importDismissed, setImportDismissed] = useState(false);
  const [exportJobId, setExportJobId] = useState<string | null>(null);
  const [exportDismissed, setExportDismissed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const imp = params.get("import");
    const exp = params.get("export");
    if (imp) setImportJobId(imp);
    if (exp) setExportJobId(exp);
    if (imp || exp) {
      params.delete("import");
      params.delete("export");
      const qs = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${qs ? `?${qs}` : ""}`
      );
    }
  }, []);

  // Poll until the job finishes, independent of the banner. Dismissing the
  // banner only hides the progress UI; it must NOT stop us from detecting
  // completion and refreshing the tiles.
  const importStatusQuery = useQuery({
    ...audienceQueries.importJob(importJobId ?? ""),
    enabled: Boolean(importJobId),
    refetchInterval: (query) =>
      isJobPolling(query.state.data?.state) ? JOB_POLL_INTERVAL_MS : false,
    retry: false,
  });
  const importStatus = importStatusQuery.data;
  const importCreatedCount = finiteNumber(importStatus?.createdCount) ?? 0;
  useEffect(() => {
    if (importStatus?.state !== "completed") return;
    // Bump the total so the tiles jump the instant the import completes, then
    // invalidate to let the (accurate, recomputed-on-read) overview confirm.
    // Only `total` is safe to bump from the job's createdCount.
    if (importCreatedCount > 0) {
      queryClient.setQueryData(
        audienceQueries.overview(organizationId).queryKey,
        (old) =>
          old
            ? {
                ...old,
                total: (finiteNumber(old.total) ?? 0) + importCreatedCount,
              }
            : old
      );
    }
    queryClient.invalidateQueries({ queryKey: audienceKeys.all });
  }, [importStatus?.state, importCreatedCount, queryClient, organizationId]);

  const exportStatusQuery = useQuery({
    ...audienceQueries.exportJob(exportJobId ?? ""),
    enabled: Boolean(exportJobId) && !exportDismissed,
    refetchInterval: (query) =>
      isJobPolling(query.state.data?.state) ? JOB_POLL_INTERVAL_MS : false,
    retry: false,
  });
  const exportStatus = exportStatusQuery.data;

  const downloadMutation = useMutation({
    mutationFn: async () => {
      if (!exportJobId) return;
      const blob = await audienceService.downloadExport(exportJobId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audience-export.${exportStatus?.format ?? "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    onError: () =>
      toast.error("We couldn't download the file. Please try again."),
  });

  const dismissImport = useStableCallback(() => setImportDismissed(true));
  const dismissExport = useStableCallback(() => setExportDismissed(true));
  const download = useStableCallback(() => downloadMutation.mutate());

  return {
    importStatus:
      importJobId && importStatus && !importDismissed ? importStatus : null,
    exportStatus:
      exportJobId && exportStatus && !exportDismissed ? exportStatus : null,
    downloading: downloadMutation.isPending,
    dismissImport,
    dismissExport,
    download,
  };
}
