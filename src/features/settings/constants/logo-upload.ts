import type { LogoUploadType } from "../types/logo-upload";

export const MAX_LOGO_FILE_SIZE = 100 * 1024 * 1024; // 100MB
/** How long the "Upload Complete!" state shows before the dialog closes. */
export const LOGO_UPLOAD_CLOSE_DELAY_MS = 1500;

export const LOGO_FILE_SIZE_ERROR = "File size exceeds 100MB limit";
export const LOGO_NO_ORG_ERROR =
  "No active organization found. Please select an organization.";
export const LOGO_UPLOAD_FALLBACK_ERROR = "Failed to upload logo";
export const FAVICON_TYPE_ERROR = "Favicons must be an ICO or PNG file.";
export const ICO_NOT_FAVICON_ERROR =
  "ICO files can only be used for the favicon - upload an SVG, PNG, or JPG logo here.";
export const LOGO_TYPE_ERROR = "Logos must be an SVG, PNG, or JPG file.";

export const LOGO_EXTENSIONS = ["svg", "png", "jpg", "jpeg"];
export const FAVICON_EXTENSIONS = ["ico", "png"];

interface LogoUploadCopy {
  /** Fills "Upload {name} logo". */
  name: string;
  description: string;
  /** `accept` attribute of the file input. */
  accept: string;
  hint: string;
}

export const LOGO_UPLOAD_COPY: Record<LogoUploadType, LogoUploadCopy> = {
  primary: {
    name: "primary",
    description: "Upload a 400×100px image",
    accept: ".svg,.png,.jpg,.jpeg",
    hint: "SVG, PNG, or JPG up to 100MB",
  },
  dark: {
    name: "dark mode",
    description: "Upload a 400×100px image",
    accept: ".svg,.png,.jpg,.jpeg",
    hint: "SVG, PNG, or JPG up to 100MB",
  },
  favicon: {
    name: "favicon",
    description: "Upload a 32×32px icon",
    accept: ".ico,.png",
    hint: "ICO or PNG up to 100MB",
  },
};
