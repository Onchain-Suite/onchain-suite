"use client";

import { useCallback, useEffect, useState } from "react";

import { useImportDestination } from "./use-import-destination";
import { useImportFile } from "./use-import-file";
import { useImportHistory } from "./use-import-history";
import { useImportPresets } from "./use-import-presets";
import { useImportProgress } from "./use-import-progress";
import { useImportSubmit } from "./use-import-submit";
import { isChainRequired } from "@/audience/imports/chain-requirement";
import type { ImportReportTarget } from "@/audience/types/import-export";
import {
  type ConsentDraft,
  consentDraftError,
  EMPTY_CONSENT_DRAFT,
} from "@/audience/utils/consent";

/**
 * The whole import wizard: file, destination, platform preset, consent, the
 * submit gate and the running job. Composed from the single-purpose hooks.
 */
export function useImportFlow() {
  const { importHistory, setImportHistory } = useImportHistory();
  const progress = useImportProgress({ setImportHistory });
  const { setImportStep, setImportJobId, resetProgress } = progress;

  const [consentDraft, setConsentDraft] =
    useState<ConsentDraft>(EMPTY_CONSENT_DRAFT);
  const consentError = consentDraftError(consentDraft);
  // The import whose outcome report (modal + PDF) is open, if any.
  const [reportTarget, setReportTarget] = useState<ImportReportTarget | null>(
    null
  );

  const onAccepted = useCallback(() => setImportJobId(null), [setImportJobId]);
  const onReady = useCallback(() => setImportStep("mapping"), [setImportStep]);
  const presets = useImportPresets();
  const { importPresets, setImportPlatform, presetHeaderSet } = presets;
  // A Substack export ZIP picks the Substack column preset, when offered.
  const onSubstackExport = useCallback(() => {
    if (importPresets.some((p) => p.platform === "substack")) {
      setImportPlatform("substack");
    }
  }, [importPresets, setImportPlatform]);
  const file = useImportFile({ onAccepted, onReady, onSubstackExport });
  const destination = useImportDestination();

  // An explicit column mapping beats the platform preset server-side, so the
  // columns a preset covers must go out unmapped. Re-run when the preset
  // changes or a new file's columns are parsed, never on a manual change, so a
  // column the user maps by hand afterwards keeps that choice.
  const { clearPresetColumns, columnsVersion } = file;
  useEffect(() => {
    clearPresetColumns(presetHeaderSet);
  }, [clearPresetColumns, presetHeaderSet, columnsVersion]);

  // See `isChainRequired`: the picker is only meaningful when the file carries
  // wallets and nothing else says which chain they are on. Email-only imports
  // used to be blocked here by a field about a column they do not contain.
  const chainRequired = isChainRequired({
    format: file.selectedImportFormat ?? undefined,
    mappings: file.csvColumns.map((c) => c.mappedTo ?? ""),
  });

  const submit = useImportSubmit({
    uploadedFile: file.uploadedFile,
    csvColumns: file.csvColumns,
    selectedImportFormat: file.selectedImportFormat,
    importPlatform: presets.importPlatform,
    destination,
    consentDraft,
    chainRequired,
    setImportJobId,
    setImportHistory,
  });

  const { resetFile } = file;
  const resetImport = useCallback(() => {
    resetProgress();
    setConsentDraft(EMPTY_CONSENT_DRAFT);
    resetFile();
  }, [resetProgress, resetFile]);

  return {
    importHistory,
    setImportHistory,
    progress,
    file,
    destination,
    presets,
    submit,
    chainRequired,
    consentDraft,
    setConsentDraft,
    consentError,
    reportTarget,
    setReportTarget,
    resetImport,
  };
}

export type ImportFlow = ReturnType<typeof useImportFlow>;
