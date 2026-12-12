"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PasteHtmlForm } from "./paste-html-form";

export interface PasteHtmlDialogProps {
  open: boolean;
  initial: string;
  onClose: () => void;
  onSave: (html: string) => void;
}

/** Paste an email's HTML, designed in another tool, for the step to send. */
export function PasteHtmlDialog({
  open,
  initial,
  onClose,
  onSave,
}: PasteHtmlDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <PasteHtmlForm
          key={initial}
          initial={initial}
          onClose={onClose}
          onSave={onSave}
        />
      </DialogContent>
    </Dialog>
  );
}

interface PastedPreviewProps {
  open: boolean;
  html: string;
  onClose: () => void;
}

/** The pasted email at full size. Sandboxed: nothing in it runs. */
PasteHtmlDialog.Preview = function PastedPreview({
  open,
  html,
  onClose,
}: PastedPreviewProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Pasted email</DialogTitle>
        </DialogHeader>
        <iframe
          title="Pasted email preview"
          sandbox=""
          srcDoc={html}
          className="abp-frame"
        />
      </DialogContent>
    </Dialog>
  );
};
