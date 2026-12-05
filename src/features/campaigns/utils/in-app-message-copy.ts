import type {
  PushFrequency,
  PushPlacement,
} from "@/campaigns/campaigns.service";
import {
  CTA_URL_ERROR,
  FREQUENCY_PHRASE,
} from "@/campaigns/constants/in-app-message";

const BLOCKED_URL_SCHEME = /^\s*(javascript|data|vbscript|file|blob):/i;

/**
 * Mirror the backend: it refuses javascript:/data:/vbscript:/file:/blob: CTA
 * links (422 / dropped field). Returns the message, or "" when the URL is fine.
 */
export function getCtaUrlError(url: string): string {
  return BLOCKED_URL_SCHEME.test(url) ? CTA_URL_ERROR : "";
}

/** Preview caption - reflects the live "Show" setting for web placements. */
export function previewBlurb(
  placement: PushPlacement,
  frequency: PushFrequency
): string {
  if (placement === "mobile-push") {
    return "Needs the mobile SDK and notification permission.";
  }
  return `Rendered by the web SDK in your dApp. Shows ${FREQUENCY_PHRASE[frequency]}.`;
}
