import { memo } from "react";

import { Progress } from "@/components/ui/progress";

import type { LogoUploadType } from "@/settings/types/logo-upload";

interface LogoFileSummaryProps {
  logoType: LogoUploadType;
  fileName: string;
  fileSize: number;
  previewUrl: string | null;
  saving: boolean;
  progress: number;
}

/** The picked file: transparent-checker preview, name, size and progress. */
export const LogoFileSummary = memo(function LogoFileSummary({
  logoType,
  fileName,
  fileSize,
  previewUrl,
  saving,
  progress,
}: LogoFileSummaryProps) {
  return (
    <div className="text-center w-full">
      {previewUrl ? (
        <div
          className={`mx-auto mb-4 flex items-center justify-center overflow-hidden rounded-xl border border-border bg-[repeating-conic-gradient(theme(colors.muted.DEFAULT)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] p-3 ${
            logoType === "favicon" ? "h-20 w-20" : "h-24 w-full max-w-xs"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- object URL preview of a local file */}
          <img
            src={previewUrl}
            alt="Logo preview"
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : null}
      <p className="font-medium text-foreground">{fileName}</p>
      <p className="text-sm text-foreground/70 mb-4">
        {(fileSize / 1024).toFixed(2)} KB
      </p>
      {saving && (
        <div className="w-full max-w-xs mx-auto space-y-2">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground">{progress}% uploaded</p>
        </div>
      )}
    </div>
  );
});
