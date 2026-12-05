import { memo, useCallback } from "react";

import { ExportPendingNotice } from "@/audience/components/exports/export-pending-notice";
import { ExportFormatButtons } from "@/audience/components/import-export/export/export-format-buttons";
import { ExportJobCard } from "@/audience/components/import-export/export/export-job-card";
import { ExportHistoryList } from "@/audience/components/import-export/jobs/export-history-list";
import type { ExportFlow } from "@/audience/hooks/use-export-flow";

interface ExportSectionProps {
  flow: ExportFlow;
}

/** The Export tab: format picker, running job and history. */
export const ExportSection = memo(function ExportSection({
  flow,
}: ExportSectionProps) {
  const {
    exportJobId,
    exportStatus,
    pendingExport,
    exportHistory,
    setExportHistory,
    exportMutation,
    cancelExportMutation,
    downloadExportMutation,
  } = flow;
  const { mutate: startExport } = exportMutation;
  const { mutate: cancelExport } = cancelExportMutation;
  const { mutate: downloadExport } = downloadExportMutation;
  const onClear = useCallback(() => setExportHistory([]), [setExportHistory]);
  const onCancel = useCallback(() => cancelExport(), [cancelExport]);
  const onDownload = useCallback(() => downloadExport(), [downloadExport]);
  return (
    <section>
      {pendingExport ? (
        <div className="mb-4">
          <ExportPendingNotice estimatedRows={pendingExport.estimatedRows} />
        </div>
      ) : null}
      <ExportFormatButtons
        disabled={exportMutation.isPending}
        onExport={startExport}
      />

      {exportJobId && (
        <ExportJobCard
          exportJobId={exportJobId}
          exportStatus={exportStatus}
          cancelPending={cancelExportMutation.isPending}
          downloadPending={downloadExportMutation.isPending}
          onCancel={onCancel}
          onDownload={onDownload}
        />
      )}

      <ExportHistoryList history={exportHistory} onClear={onClear} />
    </section>
  );
});
