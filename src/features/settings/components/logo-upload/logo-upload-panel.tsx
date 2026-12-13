import { LogoDropZone } from "./logo-drop-zone";
import { LogoFileSummary } from "./logo-file-summary";
import { LogoUploadEmptyPrompt } from "./logo-upload-empty-prompt";
import { LogoUploadFooter } from "./logo-upload-footer";
import { LogoUploadSuccess } from "./logo-upload-success";
import { useLogoUpload } from "@/settings/hooks/use-logo-upload";
import type { LogoUploadType } from "@/settings/types/logo-upload";

interface LogoUploadPanelProps {
  logoType: LogoUploadType;
  onOpenChange: (open: boolean) => void;
  onUploaded?: (payload?: unknown) => void | Promise<void>;
}

/**
 * Dialog body and footer. Mounted fresh per open and per logo type (the
 * owner keys it), so every upload starts from an empty state.
 */
export function LogoUploadPanel({
  logoType,
  onOpenChange,
  onUploaded,
}: LogoUploadPanelProps) {
  const upload = useLogoUpload({ logoType, onOpenChange, onUploaded });
  const { file } = upload;

  return (
    <>
      {upload.success ? (
        <LogoUploadSuccess />
      ) : (
        <LogoDropZone
          logoType={logoType}
          hasFile={file !== null}
          saving={upload.saving}
          inputRef={upload.inputRef}
          onFileChange={upload.selectFile}
          onBrowse={upload.browse}
        >
          {file ? (
            <LogoFileSummary
              logoType={logoType}
              fileName={file.name}
              fileSize={file.size}
              previewUrl={upload.previewUrl}
              saving={upload.saving}
              progress={upload.progress}
            />
          ) : (
            <LogoUploadEmptyPrompt logoType={logoType} />
          )}
        </LogoDropZone>
      )}
      <LogoUploadFooter
        saving={upload.saving}
        success={upload.success}
        hasFile={file !== null}
        onCancel={upload.cancel}
        onUpload={upload.upload}
      />
    </>
  );
}
