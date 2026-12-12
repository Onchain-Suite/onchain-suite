"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { CanvaDesignPicker } from "./canva-design-picker";
import { ContentGate } from "./content-gate";
import { FigmaFramePicker } from "./figma-frame-picker";
import type { ContentImage } from "@/integrations/types/content-image";

export type ContentSource = "canva" | "figma";

interface SourceCopy {
  name: string;
  description: string;
}

const COPY: Record<ContentSource, SourceCopy> = {
  canva: {
    name: "Canva",
    description: "Pick a design and it lands in your email as an image.",
  },
  figma: {
    name: "Figma",
    description: "Paste a file link, pick a frame, and it lands as an image.",
  },
};

export interface ContentImportDialogProps {
  /** Which tool to import from; null keeps the dialog closed. */
  source: ContentSource | null;
  onClose: () => void;
  /** The exported image, already hosted, for the editor to insert. */
  onInsert: (image: ContentImage) => void;
  /** Save the email before leaving to connect. */
  onBeforeLeave?: () => Promise<boolean>;
}

/**
 * Import from Canva or Figma into an email. Integration-owned (it talks to
 * the integration services and runs their connect flow); the editor only
 * opens it and inserts what comes back. Load it with next/dynamic.
 */
export function ContentImportDialog({
  source,
  onClose,
  onInsert,
  onBeforeLeave,
}: ContentImportDialogProps) {
  const copy = source ? COPY[source] : null;
  const insert = (image: ContentImage) => {
    onInsert(image);
    onClose();
  };
  return (
    <Dialog
      open={Boolean(source)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] gap-4 overflow-y-auto sm:max-w-2xl">
        {source && copy ? (
          <>
            <DialogHeader>
              <DialogTitle>Import from {copy.name}</DialogTitle>
              <DialogDescription>{copy.description}</DialogDescription>
            </DialogHeader>
            <ContentGate
              id={source}
              name={copy.name}
              onBeforeLeave={onBeforeLeave}
            >
              {source === "canva" ? (
                <CanvaDesignPicker
                  onInsert={insert}
                  onBeforeLeave={onBeforeLeave}
                />
              ) : (
                <FigmaFramePicker
                  onInsert={insert}
                  onBeforeLeave={onBeforeLeave}
                />
              )}
            </ContentGate>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
