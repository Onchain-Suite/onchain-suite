import { memo } from "react";

import { ConsentDeclarationFields } from "@/audience/components/consent/consent-declaration-fields";
import { XMarkIcon } from "@/audience/components/import-export/icons";
import { ImportActionBar } from "@/audience/components/import-export/import/import-action-bar";
import { ImportColumnGrid } from "@/audience/components/import-export/import/import-column-grid";
import { ImportFilePreviewCard } from "@/audience/components/import-export/import/import-file-preview-card";
import { PlatformPresetSelect } from "@/audience/components/import-export/import/platform-preset-select";
import type { ImportFlow } from "@/audience/hooks/use-import-flow";
import {
  importButtonLabel,
  importButtonTitle,
  type ImportReadinessInput,
  importReadySummary,
  isImportDisabled,
} from "@/audience/utils/import-export/import-readiness";

interface ImportMappingStepProps {
  flow: ImportFlow;
}

/** Second step: preview the file, map CSV columns, declare consent, import. */
export const ImportMappingStep = memo(function ImportMappingStep({
  flow,
}: ImportMappingStepProps) {
  const {
    file,
    destination,
    presets,
    submit,
    chainRequired,
    consentDraft,
    setConsentDraft,
    consentError,
    resetImport,
  } = flow;
  const { uploadedFile, selectedImportFormat, csvColumns, mappedCount } = file;
  const { importPresets, importPlatform, selectedPreset } = presets;
  const isCsv = selectedImportFormat === "csv";
  const estimating = submit.estimateMutation.isPending;
  const importing = submit.isImporting || submit.importMutation.isPending;
  const readiness: ImportReadinessInput = {
    hasFile: uploadedFile !== null,
    format: selectedImportFormat,
    selectedListId: destination.selectedListId,
    selectedChain: destination.selectedChain,
    chainRequired,
    consentError,
    busy: importing || estimating,
  };
  const presetLabel =
    importPlatform && selectedPreset ? selectedPreset.label : null;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium">
            {isCsv ? "Map CSV Columns" : "Import JSON"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {uploadedFile?.name}
            {isCsv
              ? ` · ${mappedCount} of ${csvColumns.length} columns mapped`
              : ""}
          </p>
        </div>
        <button
          onClick={resetImport}
          aria-label="Cancel import"
          className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-card"
        >
          <XMarkIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {isCsv && importPresets.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <PlatformPresetSelect
            presets={importPresets}
            value={importPlatform}
            onChange={presets.setImportPlatform}
          />
          {importPlatform && selectedPreset ? (
            <p className="text-xs text-muted-foreground">
              The {selectedPreset.label} preset maps recognized CSV headers
              automatically on import. Columns you map manually below override
              the preset.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Pick a platform to auto-map its CSV export headers, or map columns
              manually below.
            </p>
          )}
        </div>
      )}

      {uploadedFile && (
        <ImportFilePreviewCard
          file={uploadedFile}
          format={selectedImportFormat}
          previewTable={file.previewTable}
          previewText={file.filePreviewText}
          previewError={file.filePreviewError}
        />
      )}

      {isCsv ? (
        <ImportColumnGrid
          columns={csvColumns}
          importPlatform={importPlatform}
          presetHeaderSet={presets.presetHeaderSet}
          onMap={file.updateMapping}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Ready to import JSON file. No field mapping is required.
        </div>
      )}

      <div className="mt-8">
        <ConsentDeclarationFields
          value={consentDraft}
          onChange={setConsentDraft}
          // Nothing picked yet is the starting state, not an error.
          error={consentDraft.source ? consentError : null}
          showRowDateNote={isCsv}
        />
      </div>

      <ImportActionBar
        summary={importReadySummary({
          format: selectedImportFormat,
          mappedCount,
          presetLabel,
        })}
        buttonTitle={importButtonTitle(readiness)}
        disabled={isImportDisabled(readiness)}
        label={importButtonLabel(estimating, importing)}
        onCancel={resetImport}
        onImport={submit.handleImport}
      />
    </div>
  );
});
