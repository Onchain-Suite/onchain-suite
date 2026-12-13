import type { ChangeEvent, ReactNode, RefObject } from "react";

import { Button } from "@/components/ui/button";

import { LOGO_UPLOAD_COPY } from "@/settings/constants/logo-upload";
import type { LogoUploadType } from "@/settings/types/logo-upload";

/** Hover: the brand-blue border, and a 5% brand-blue wash (was rgba(23, 39, 224, 0.05)). */
const HOVER_CLASS =
  "hover:border-[var(--brand-blue)] hover:bg-[color-mix(in_srgb,var(--brand-blue)_5%,transparent)]";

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
      {/* Mouse shortcut only: the Choose/Change file button inside is the keyboard path. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        onClick={() => !saving && onBrowse()}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-foreground/20 bg-muted/50 p-10 transition-all ${HOVER_CLASS} ${!saving ? "cursor-pointer" : "cursor-default"} lg:p-12`}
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
      </div>
    </div>
  );
}
