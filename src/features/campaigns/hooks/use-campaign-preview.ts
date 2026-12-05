"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import type { UseFormReturn } from "react-hook-form";

import { extractEmailContent } from "@/lib/utils";

import { campaignKeys } from "@/campaigns/campaigns.queries";
import { campaignsService } from "@/campaigns/campaigns.service";
import {
  buildRenderRequest,
  extractMissingFields,
} from "@/campaigns/utils/preview-render";
import type { CampaignFormData } from "@/campaigns/validations";

export interface CanonicalPreview {
  html: string;
  text: string;
  missingFields: string[];
}

const hasContent = (extracted: ReturnType<typeof extractEmailContent>) =>
  (extracted.html?.trim().length ?? 0) > 0 ||
  (extracted.textVersion?.trim().length ?? 0) > 0;

/** The rendered email: the preview render, else the saved email content. */
async function fetchCanonicalPreview(
  campaignId: string,
  form: UseFormReturn<CampaignFormData>
): Promise<CanonicalPreview> {
  if (!campaignId) throw new Error("Missing campaign id.");
  const preview = await campaignsService.preview(
    campaignId,
    buildRenderRequest(form.getValues())
  );
  const extracted = extractEmailContent(preview);
  if (hasContent(extracted)) {
    return {
      html: extracted.html ?? "",
      text: extracted.textVersion ?? "",
      missingFields: extractMissingFields(preview),
    };
  }

  try {
    const email = await campaignsService.getEmailContent(campaignId);
    const saved = extractEmailContent(email);
    if (hasContent(saved)) {
      return {
        html: saved.html ?? "",
        text: saved.textVersion ?? "",
        missingFields: [],
      };
    }
  } catch (_e) {
    String(_e);
  }
  throw new Error(
    "This campaign has no rendered email content yet. Save or regenerate the email before launch."
  );
}

/** The selected template is part of the key so re-selecting one invalidates the
 *  cached render. */
const campaignPreviewQuery = (
  campaignId: string,
  templateId: string,
  form: UseFormReturn<CampaignFormData>,
  enabled: boolean
) =>
  queryOptions({
    queryKey: campaignKeys.preview(campaignId, templateId),
    queryFn: () => fetchCanonicalPreview(campaignId, form),
    enabled: campaignId.length > 0 && enabled,
    retry: false,
  });

/**
 * Auto-load the rendered email as soon as the review step opens - no manual
 * "Generate preview" click. Skipped for non-email channels, which render their
 * own mock-up from the form.
 */
export function useCampaignPreview(
  form: UseFormReturn<CampaignFormData>,
  campaignId: string,
  templateId: string,
  enabled: boolean
) {
  const query = useQuery(
    campaignPreviewQuery(campaignId, templateId, form, enabled)
  );
  return {
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    html: query.data?.html ?? "",
    missingFields: query.data?.missingFields ?? [],
    errorMessage:
      query.error instanceof Error
        ? query.error.message
        : "Failed to generate preview.",
  };
}
