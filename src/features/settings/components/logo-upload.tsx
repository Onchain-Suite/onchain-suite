import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { LogoUploadPanel } from "./logo-upload/logo-upload-panel";
import { LOGO_UPLOAD_COPY } from "@/settings/constants/logo-upload";
import type { LogoUploadType } from "@/settings/types/logo-upload";

interface LogoUploadProps {
  showLogoUploadModal: boolean;
  setShowLogoUploadModal: (show: boolean) => void;
  logoUploadType: LogoUploadType;
  onUploaded?: (payload?: unknown) => void | Promise<void>;
}

const LogoUpload = ({
  showLogoUploadModal,
  setShowLogoUploadModal,
  logoUploadType,
  onUploaded,
}: LogoUploadProps) => {
  const copy = LOGO_UPLOAD_COPY[logoUploadType];
  return (
    <Dialog open={showLogoUploadModal} onOpenChange={setShowLogoUploadModal}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-light tracking-tight text-foreground">
            Upload {copy.name} logo
          </DialogTitle>
          <DialogDescription className="text-foreground/70">
            {copy.description}
          </DialogDescription>
        </DialogHeader>
        <LogoUploadPanel
          key={logoUploadType}
          logoType={logoUploadType}
          onOpenChange={setShowLogoUploadModal}
          onUploaded={onUploaded}
        />
      </DialogContent>
    </Dialog>
  );
};

export default LogoUpload;
