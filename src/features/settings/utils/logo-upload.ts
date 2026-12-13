import axios from "axios";

import { isJsonObject } from "@/lib/utils";

import type { BrandingEnvelope } from "@/types/organization";

import {
  FAVICON_EXTENSIONS,
  FAVICON_TYPE_ERROR,
  ICO_NOT_FAVICON_ERROR,
  LOGO_EXTENSIONS,
  LOGO_FILE_SIZE_ERROR,
  LOGO_TYPE_ERROR,
  LOGO_UPLOAD_FALLBACK_ERROR,
  MAX_LOGO_FILE_SIZE,
} from "../constants/logo-upload";
import type { LogoUploadType } from "../types/logo-upload";

interface FileLike {
  name: string;
  size: number;
}

/**
 * Per-type allowed uploads. ICO is only valid for the favicon slot -
 * primary/dark logos must be SVG/PNG/JPG. Returns the error, or null.
 */
export function validateLogoFileType(
  candidate: FileLike,
  type: LogoUploadType
): string | null {
  const name = candidate.name.toLowerCase();
  const extension = name.includes(".") ? (name.split(".").pop() ?? "") : "";
  if (type === "favicon") {
    return FAVICON_EXTENSIONS.includes(extension) ? null : FAVICON_TYPE_ERROR;
  }
  if (extension === "ico") return ICO_NOT_FAVICON_ERROR;
  return LOGO_EXTENSIONS.includes(extension) ? null : LOGO_TYPE_ERROR;
}

export function isLogoFileTooLarge(candidate: FileLike): boolean {
  return candidate.size > MAX_LOGO_FILE_SIZE;
}

/** The first reason a picked file is rejected (type, then size), or null. */
export function validateLogoSelection(
  candidate: FileLike,
  type: LogoUploadType
): string | null {
  const typeError = validateLogoFileType(candidate, type);
  if (typeError) return typeError;
  return isLogoFileTooLarge(candidate) ? LOGO_FILE_SIZE_ERROR : null;
}

const URL_KEY_BY_TYPE: Record<LogoUploadType, string> = {
  primary: "primaryLogoUrl",
  dark: "darkLogoUrl",
  favicon: "faviconUrl",
};

/**
 * The branding fields an upload response lets us show before the refetch
 * lands, or null when the response carries nothing usable.
 */
export function buildBrandingPatch(
  payload: unknown,
  type: LogoUploadType
): Record<string, unknown> | null {
  const root = isJsonObject(payload) ? payload : undefined;
  const preview = isJsonObject(root?.logoPreview)
    ? root.logoPreview
    : undefined;
  const variants = isJsonObject(root?.logoVariants)
    ? root.logoVariants
    : undefined;
  const url =
    (typeof root?.url === "string" && root.url) ||
    (typeof preview?.primaryUrl === "string" && preview.primaryUrl) ||
    (typeof preview?.darkUrl === "string" && preview.darkUrl) ||
    (typeof preview?.faviconUrl === "string" && preview.faviconUrl) ||
    undefined;
  const patch: Record<string, unknown> = {
    ...(preview ? { logoPreview: preview } : {}),
    ...(variants ? { logoVariants: variants } : {}),
  };
  if (url) patch[URL_KEY_BY_TYPE[type]] = url;
  return Object.keys(patch).length === 0 ? null : patch;
}

/**
 * The branding cache holds the `{ success, data }` envelope: merge into
 * `data` (a root-level merge is invisible to readBrandingData).
 */
export function mergeBrandingEnvelope(
  current: BrandingEnvelope | undefined,
  patch: Record<string, unknown>
): BrandingEnvelope {
  return {
    ...current,
    success: true,
    data: { ...(isJsonObject(current?.data) ? current.data : {}), ...patch },
  };
}

/** A readable message for a failed upload (API body, then Error, then fallback). */
export function extractUploadErrorMessage(error: unknown): string {
  const axiosErr = axios.isAxiosError(error) ? error : undefined;
  const responseData = axiosErr?.response?.data;
  const errorData = isJsonObject(responseData) ? responseData : undefined;
  const nestedError = errorData?.error;
  if (typeof nestedError === "string") return nestedError;
  if (typeof errorData?.details === "string") return errorData.details;
  if (isJsonObject(nestedError)) {
    return typeof nestedError.message === "string"
      ? nestedError.message
      : JSON.stringify(nestedError);
  }
  if (error instanceof Error) return error.message;
  return LOGO_UPLOAD_FALLBACK_ERROR;
}

/**
 * Whole-number upload progress. An empty (0-byte) or unknown total reads as
 * 0%, never NaN or Infinity.
 */
export function uploadPercent(loaded: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.round((loaded * 100) / total));
}
