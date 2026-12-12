import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

export const LogoUploadSuccess = memo(function LogoUploadSuccess() {
  return (
    <div className="mt-6 flex flex-col items-center justify-center py-8 text-center animate-in fade-in zoom-in duration-300">
      <CheckCircleIcon className="h-12 w-12 text-primary" aria-hidden="true" />
      <h3 className="mt-4 text-lg font-medium text-foreground">
        Upload Complete!
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Your logo has been updated successfully.
      </p>
    </div>
  );
});
