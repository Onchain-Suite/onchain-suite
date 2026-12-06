"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { intelligenceService } from "@/intelligence/intelligence.service";
import { triggerDownload } from "@/intelligence/utils/report-format";

/** Report payload for a stored query plus the CSV download action. */
export function useReportData(queryId: string) {
  const [csvPending, setCsvPending] = useState(false);

  const reportQuery = useQuery({
    queryKey: ["intelligence", "query", queryId, "report-data"],
    queryFn: () => intelligenceService.getQueryReportData(queryId),
    enabled: queryId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const downloadCsv = useStableCallback(async () => {
    setCsvPending(true);
    try {
      const { blob, filename } =
        await intelligenceService.downloadQueryCsv(queryId);
      const url = URL.createObjectURL(blob);
      triggerDownload(url, filename);
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download CSV");
    } finally {
      setCsvPending(false);
    }
  });

  return { reportQuery, csvPending, downloadCsv };
}
