import { motion } from "motion/react";
import type { ChangeEvent, ReactNode, RefObject } from "react";

import { Button } from "@/components/ui/button";

import { LOGO_UPLOAD_COPY } from "@/settings/constants/logo-upload";
import type { LogoUploadType } from "@/settings/types/logo-upload";

const HOVER_STYLE = {
  borderColor: "var(--brand-blue)",
  backgroundColor: "rgba(23, 39, 224, 0.05)",
};

interface LogoDropZoneProps {
  logoType: LogoUploadType;
  hasFile: boolean;
  saving: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBrowse: () => void;
  /** The empty prompt, or the picked file's summary. */
  children: ReactNode;
}

/** The pick button is hidden while a picked file uploads. */
function resolvePickLabel(hasFile: boolean, saving: boolean): string | null {
  if (!hasFile) return "Choose file";
  return saving ? null : "Change file";
}

export function LogoDropZone({
  logoType,
  hasFile,
  saving,
  inputRef,
  onFileChange,
  onBrowse,
  children,
}: LogoDropZoneProps) {
  const pickLabel = resolvePickLabel(hasFile, saving);
  return (
    <div className="mt-6">
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept={LOGO_UPLOAD_COPY[logoType].accept}
        onChange={onFileChange}
      />
      <motion.div
        whileHover={HOVER_STYLE}
        onClick={() => !saving && onBrowse()}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-foreground/20 bg-muted/50 p-10 transition-all ${!saving ? "cursor-pointer" : "cursor-default"} lg:p-12`}
      >
        {children}
        {pickLabel ? (
          <Button
            variant="outline"
            className="mt-6 border-foreground/20 bg-transparent text-foreground"
            onClick={(e) => {
              e.stopPropagation();
              onBrowse();
            }}
          >
            {pickLabel}
          </Button>
        ) : null}
      </motion.div>
    </div>
  );
}
