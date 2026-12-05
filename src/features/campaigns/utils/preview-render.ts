import { isJsonObject } from "@/lib/utils";

import type { CampaignRenderRequest } from "@/campaigns/campaigns.service";
import type { CampaignFormData } from "@/campaigns/validations";

const nonBlank = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

/** The preview render body: blank fields are omitted, reply-to only when on. */
export function buildRenderRequest(
  values: CampaignFormData
): CampaignRenderRequest {
  const replyToEmail = values.replyToEmail?.trim();
  return {
    subject: nonBlank(values.emailSubject),
    previewText: nonBlank(values.previewText),
    senderName: nonBlank(values.senderName),
    senderEmail: nonBlank(values.senderEmail),
    replyToEmail:
      values.useReplyTo && replyToEmail && replyToEmail.length > 0
        ? replyToEmail
        : undefined,
  };
}

/** `missingFields` (merge variables that will not resolve) from a preview
 *  response, at the root or under `data`. */
export function extractMissingFields(payload: unknown): string[] {
  const candidates = [
    payload,
    isJsonObject(payload) ? payload.data : undefined,
  ];
  for (const candidate of candidates) {
    if (isJsonObject(candidate) && Array.isArray(candidate.missingFields)) {
      return candidate.missingFields.filter(
        (f): f is string => typeof f === "string" && f.length > 0
      );
    }
  }
  return [];
}
