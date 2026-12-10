"use client";

import type React from "react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import {
  MAX_UPLOAD_BYTES,
  PREVIEW_READ_BYTES,
  SNIPPET_READ_BYTES,
} from "@/audience/constants/import-export";
import type { CSVColumn, PreviewTable } from "@/audience/types/import-export";
import {
  clearPresetMappedColumns,
  parseCsvColumns,
} from "@/audience/utils/import-export/csv-columns";
import { detectImportFormat } from "@/audience/utils/import-export/import-format";
import {
  buildSnippetPreview,
  csvToTable,
} from "@/audience/utils/import-export/preview-table";
import { readFileSnippetText } from "@/audience/utils/import-export/read-file";
import {
  extractSubstackSubscriberCsv,
  isZipFile,
} from "@/audience/utils/import-export/substack-export";

interface UseImportFileOptions {
  /** A valid file was picked; the previous job (if any) no longer applies. */
  onAccepted: () => void;
  /** The file was read and the mapping step can show. */
  onReady: () => void;
  /** A Substack export ZIP was unpacked to its subscriber CSV. */
  onSubstackExport?: () => void;
}

/** The chosen file, its preview, the CSV column mapping and drag-drop state. */
export function useImportFile({
  onAccepted,
  onReady,
  onSubstackExport,
}: UseImportFileOptions) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [csvColumns, setCsvColumns] = useState<CSVColumn[]>([]);
  // Bumped each time a file's columns are parsed, so the wizard can re-apply
  // the platform preset to a new file (even one with the same headers) without
  // reacting to every manual mapping change.
  const [columnsVersion, setColumnsVersion] = useState(0);
  const [filePreviewText, setFilePreviewText] = useState<string>("");
  const [filePreviewError, setFilePreviewError] = useState<string>("");
  const [previewTable, setPreviewTable] = useState<PreviewTable | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The latest pick wins: a ZIP still unpacking must not replace a file
  // chosen after it.
  const pickRef = useRef(0);

  const selectedImportFormat = uploadedFile
    ? (detectImportFormat(uploadedFile.name) ?? null)
    : null;
  const mappedCount = csvColumns.filter((c) => c.mappedTo).length;

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const acceptFile = useCallback(
    (file: File) => {
      if (!detectImportFormat(file.name)) {
        toast.error(
          "Only CSV and JSON files, or the ZIP Substack exports, are supported"
        );
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(
          "That file is over 100MB. Split your contacts into a few smaller files (each under 100MB) and import them one at a time."
        );
        return;
      }

      setUploadedFile(file);
      onAccepted();
      setFilePreviewError("");
      setFilePreviewText("");
      setPreviewTable(null);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (file.name.toLowerCase().endsWith(".csv")) {
          setCsvColumns(parseCsvColumns(text));
          setColumnsVersion((v) => v + 1);
          setPreviewTable(csvToTable(text));
          onReady();
          return;
        }

        setCsvColumns([]);
        onReady();
      };
      reader.readAsText(file.slice(0, PREVIEW_READ_BYTES));

      (async () => {
        try {
          const snippet = await readFileSnippetText(file, SNIPPET_READ_BYTES);
          const preview = buildSnippetPreview(
            snippet,
            file.name.toLowerCase().endsWith(".json")
          );
          if (preview.table) {
            setPreviewTable(preview.table);
            return;
          }
          setFilePreviewText(preview.text);
        } catch (e) {
          setFilePreviewError(
            e instanceof Error ? e.message : "Preview unavailable"
          );
        }
      })().catch(() => undefined);
    },
    [onAccepted, onReady]
  );

  const handleFileSelect = useCallback(
    (file: File) => {
      const pick = ++pickRef.current;
      if (!isZipFile(file.name)) {
        acceptFile(file);
        return;
      }
      // Substack's export is a ZIP; the subscriber CSV inside is the import.
      const toastId = toast.loading("Finding the subscriber list in the ZIP…");
      extractSubstackSubscriberCsv(file, { maxBytes: MAX_UPLOAD_BYTES })
        .then((csv) => {
          toast.dismiss(toastId);
          if (pick !== pickRef.current) return;
          onSubstackExport?.();
          acceptFile(csv);
        })
        .catch((e: unknown) => {
          if (pick !== pickRef.current) {
            toast.dismiss(toastId);
            return;
          }
          toast.error(
            e instanceof Error ? e.message : "This ZIP could not be read",
            { id: toastId }
          );
        });
    },
    [acceptFile, onSubstackExport]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      // Same checks as the file picker (case-insensitive extension, size),
      // so a dropped "contacts.CSV" works and an unsupported file says why.
      const [file] = Array.from(e.dataTransfer.files);
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const updateMapping = useCallback((index: number, value: string) => {
    setCsvColumns((prev) =>
      prev.map((col, i) => (i === index ? { ...col, mappedTo: value } : col))
    );
  }, []);

  /** Unmap the columns a platform preset covers (lowercased headers). */
  const clearPresetColumns = useCallback(
    (presetHeaders: ReadonlySet<string>) => {
      setCsvColumns((prev) => clearPresetMappedColumns(prev, presetHeaders));
    },
    []
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const resetFile = useCallback(() => {
    setUploadedFile(null);
    setCsvColumns([]);
    setPreviewTable(null);
    setFilePreviewText("");
    setFilePreviewError("");
  }, []);

  return {
    dragActive,
    uploadedFile,
    csvColumns,
    columnsVersion,
    filePreviewText,
    filePreviewError,
    previewTable,
    fileInputRef,
    selectedImportFormat,
    mappedCount,
    handleDrag,
    handleDrop,
    handleFileInput,
    updateMapping,
    clearPresetColumns,
    openFilePicker,
    resetFile,
  };
}

export type ImportFile = ReturnType<typeof useImportFile>;
