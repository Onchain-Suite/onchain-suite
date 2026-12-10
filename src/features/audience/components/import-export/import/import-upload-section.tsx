import { memo, useCallback } from "react";

import { FormatHelp } from "@/audience/components/import-export/import/format-help";
import { ImportDestinationCard } from "@/audience/components/import-export/import/import-destination-card";
import { ImportDropzone } from "@/audience/components/import-export/import/import-dropzone";
import { PlatformPresetSelect } from "@/audience/components/import-export/import/platform-preset-select";
import { ImportHistoryList } from "@/audience/components/import-export/jobs/import-history-list";
import type { ImportFlow } from "@/audience/hooks/use-import-flow";

interface ImportUploadSectionProps {
  flow: ImportFlow;
}

/** The Import tab's first step: destination, platform preset, dropzone, history. */
export const ImportUploadSection = memo(function ImportUploadSection({
  flow,
}: ImportUploadSectionProps) {
  const {
    file,
    destination,
    presets,
    chainRequired,
    importHistory,
    setImportHistory,
    setReportTarget,
  } = flow;
  const onClear = useCallback(() => setImportHistory([]), [setImportHistory]);
  const onViewReport = useCallback(
    (jobId: string, fileName: string) => setReportTarget({ jobId, fileName }),
    [setReportTarget]
  );
  return (
    <section>
      <input
        ref={file.fileInputRef}
        type="file"
        accept=".csv,.json,.zip"
        onChange={file.handleFileInput}
        className="hidden"
      />

      <ImportDestinationCard
        destination={destination}
        chainRequired={chainRequired}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-foreground">Upload contacts</h3>
        <div className="flex items-center gap-3">
          <PlatformPresetSelect
            presets={presets.importPresets}
            value={presets.importPlatform}
            onChange={presets.setImportPlatform}
          />
          <FormatHelp />
        </div>
      </div>
      <ImportDropzone
        dragActive={file.dragActive}
        onDrag={file.handleDrag}
        onDrop={file.handleDrop}
        onSelectFile={file.openFilePicker}
      />

      <ImportHistoryList
        history={importHistory}
        onClear={onClear}
        onViewReport={onViewReport}
      />
    </section>
  );
});
