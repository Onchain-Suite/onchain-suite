import { RefreshIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

interface LogoUploadFooterProps {
  /** An upload is in flight (the only time Cancel is locked). */
  saving: boolean;
  /** The upload finished; the dialog is about to close. */
  success: boolean;
  hasFile: boolean;
  onCancel: () => void;
  onUpload: () => void;
}

export const LogoUploadFooter = memo(function LogoUploadFooter({
  saving,
  success,
  hasFile,
  onCancel,
  onUpload,
}: LogoUploadFooterProps) {
  return (
    <DialogFooter className="mt-6 sm:justify-between">
      <Button
        variant="outline"
        onClick={onCancel}
        disabled={saving}
        className="border-foreground/20 text-foreground"
      >
        Cancel
      </Button>
      <Button
        onClick={onUpload}
        disabled={saving || success || !hasFile}
        className="bg-primary text-primary-foreground hover:bg-primary/90"
      >
        {saving ? (
          <ArrowPathIcon
            className="mr-2 h-4 w-4 animate-spin"
            aria-hidden="true"
          />
        ) : (
          "Upload logo"
        )}
      </Button>
    </DialogFooter>
  );
});
