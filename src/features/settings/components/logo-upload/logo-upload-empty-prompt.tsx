import { Upload04Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";

import { LOGO_UPLOAD_COPY } from "@/settings/constants/logo-upload";
import type { LogoUploadType } from "@/settings/types/logo-upload";

const ArrowUpTrayIcon = hugeicon(Upload04Icon, "ArrowUpTrayIcon");

interface LogoUploadEmptyPromptProps {
  logoType: LogoUploadType;
}

export const LogoUploadEmptyPrompt = memo(function LogoUploadEmptyPrompt({
  logoType,
}: LogoUploadEmptyPromptProps) {
  return (
    <>
      <ArrowUpTrayIcon
        className="h-10 w-10 text-muted-foreground"
        aria-hidden="true"
      />
      <p className="mt-4 text-sm font-medium text-foreground">
        Drop your file here, or browse
      </p>
      <p className="mt-1 text-xs text-foreground/70">
        {LOGO_UPLOAD_COPY[logoType].hint}
      </p>
    </>
  );
});
