import { type DragEvent, memo } from "react";

import { CloudArrowUpIcon } from "@/audience/components/import-export/icons";

interface ImportDropzoneProps {
  dragActive: boolean;
  onDrag: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  onSelectFile: () => void;
}

/** Drag-and-drop target with a "Select File" button. */
export const ImportDropzone = memo(function ImportDropzone({
  dragActive,
  onDrag,
  onDrop,
  onSelectFile,
}: ImportDropzoneProps) {
  return (
    <div
      onDragEnter={onDrag}
      onDragLeave={onDrag}
      onDragOver={onDrag}
      onDrop={onDrop}
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all shadow-md hover:shadow-lg sm:p-20 ${
        dragActive
          ? "border-primary bg-primary/10 scale-105"
          : "border-border hover:border-primary/50 hover:bg-card"
      }`}
    >
      <CloudArrowUpIcon
        className="mb-4 h-12 w-12 text-primary"
        aria-hidden="true"
      />
      <p className="text-lg font-medium">Drop files here or click to upload</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Supports CSV and JSON, or the ZIP Substack exports
      </p>
      <button
        onClick={onSelectFile}
        className="mt-6 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/20"
      >
        Select File
      </button>
    </div>
  );
});
