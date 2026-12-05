"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import type {
  ChannelFlags,
  WizardSummaryRow,
  WizardSummaryValues,
} from "@/campaigns/types/campaign-form";
import {
  buildPushRows,
  buildWizardSummary,
  resolveTemplateName,
} from "@/campaigns/utils/wizard-summary";
import type { CampaignFormData } from "@/campaigns/validations";
import { LIBRARY_EMAIL_TEMPLATES, templatesService } from "@/templates";

export interface WizardSummaryView {
  summary: WizardSummaryValues;
  pushRows: WizardSummaryRow[] | undefined;
  smartSending: boolean;
}

/**
 * What the persistent summary rail shows, derived from the form so it stays in
 * sync across steps. Subscribes only to the fields it displays, so typing in a
 * message field never re-renders it.
 */
export function useWizardSummary(
  form: UseFormReturn<CampaignFormData>,
  organizationId: string | null,
  flags: ChannelFlags
): WizardSummaryView {
  const { control } = form;
  const [
    campaignName,
    selectedTemplate,
    senderName,
    senderEmail,
    sendOption,
    pushCtaUrl,
    pushDelivery,
    pushExpiresDays,
    smartSending,
  ] = useWatch({
    control,
    name: [
      "campaignName",
      "selectedTemplate",
      "senderName",
      "senderEmail",
      "sendOption",
      "pushCtaUrl",
      "pushDelivery",
      "pushExpiresDays",
      "smartSending",
    ],
  });

  // Saved templates, so the summary can show a template's NAME instead of its
  // backend id (library templates resolve locally without a fetch).
  const summaryTemplatesQuery = useQuery({
    queryKey: ["templates", "list", "campaign-summary", organizationId],
    enabled: Boolean(organizationId),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: () => templatesService.list({}, organizationId ?? undefined),
  });

  const templateId = selectedTemplate ?? "";
  const templateName = useMemo(
    () =>
      resolveTemplateName(
        templateId,
        summaryTemplatesQuery.data ?? [],
        LIBRARY_EMAIL_TEMPLATES
      ),
    [templateId, summaryTemplatesQuery.data]
  );

  const summary = buildWizardSummary({
    flags,
    campaignName: campaignName ?? "",
    senderName,
    senderEmail,
    templateName,
    sendOption,
  });

  const pushRows = flags.isPush
    ? buildPushRows({
        ctaUrl: pushCtaUrl,
        delivery: pushDelivery,
        expiresDays: pushExpiresDays,
        smartSending,
      })
    : undefined;

  return { summary, pushRows, smartSending: Boolean(smartSending) };
}
