import { RefreshIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TemplatePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  html: string;
  loading: boolean;
}

export function TemplatePreviewDialog({
  open,
  onOpenChange,
  title,
  html,
  loading,
}: TemplatePreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{title || "Template preview"}</DialogTitle>
        </DialogHeader>
        <div className="h-[70vh] overflow-hidden rounded-xl border border-border bg-email-canvas">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              <Icon icon={RefreshIcon} className="mr-2 h-4 w-4 animate-spin" />
              Loading preview…
            </div>
          ) : html.trim().length > 0 ? (
            <iframe
              title="Template HTML preview"
              sandbox="allow-same-origin allow-scripts"
              srcDoc={html}
              className="h-full w-full"
              style={{ border: "none" }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No preview available.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
