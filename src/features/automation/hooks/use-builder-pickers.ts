"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { audienceQueries } from "@/audience";
import { automationBuilderQueries } from "@/automation/automation-builder.queries";
import {
  buildCampaignOptions,
  buildFormOptions,
  buildSegmentOptions,
  buildTagOptions,
  normalizeEmailTemplates,
} from "@/automation/utils/builder-options";
import { useFormsList } from "@/forms";
import { senderIdentitiesQueries, senderIdentitiesSelectors } from "@/settings";

/**
 * The option lists behind the step panel's pickers: email templates, verified
 * senders, campaigns, lists, forms and tags. A step references a real record
 * instead of a hand-typed id. Each inherits the builder's no-refetch,
 * fail-soft query defaults.
 */
export function useBuilderPickers() {
  const emailTemplatesQuery = useQuery(
    automationBuilderQueries.emailTemplates()
  );
  const emailTemplateOptions = useMemo(
    () => normalizeEmailTemplates(emailTemplatesQuery.data ?? []),
    [emailTemplatesQuery.data]
  );

  // Verified sender identities feed the send_email node's "Sender" picker.
  // The backend resolves node `senderEmail` → org default identity →
  // most-recently-verified identity → platform fallback (docs/backend.md).
  const senderIdentitiesQuery = useQuery({
    ...senderIdentitiesQueries.list(),
    select: senderIdentitiesSelectors.verified,
  });
  const verifiedSenderIdentities = useMemo(
    () => senderIdentitiesQuery.data ?? [],
    [senderIdentitiesQuery.data]
  );

  const campaignsQuery = useQuery(automationBuilderQueries.campaigns());
  const campaignOptions = useMemo(
    () => buildCampaignOptions(campaignsQuery.data ?? []),
    [campaignsQuery.data]
  );

  const segmentsQuery = useQuery(audienceQueries.segments({ limit: 100 }));
  const segmentOptions = useMemo(
    () => buildSegmentOptions(segmentsQuery.data ?? []),
    [segmentsQuery.data]
  );

  // Org capture forms for the "Form submitted" trigger picker. Shares the
  // forms-list cache (FORMS_KEY) with the forms feature.
  const formsQuery = useFormsList();
  const formOptions = useMemo(
    () => buildFormOptions(formsQuery.data ?? []),
    [formsQuery.data]
  );

  const tagsQuery = useQuery(audienceQueries.tags());
  const tagOptions = useMemo(
    () => buildTagOptions(tagsQuery.data ?? []),
    [tagsQuery.data]
  );

  return {
    emailTemplateOptions,
    verifiedSenderIdentities,
    sendersLoading: senderIdentitiesQuery.isLoading,
    campaignOptions,
    campaignsLoading: campaignsQuery.isLoading,
    segmentOptions,
    segmentsLoading: segmentsQuery.isLoading,
    formOptions,
    formsLoading: formsQuery.isLoading,
    tagOptions,
    tagsLoading: tagsQuery.isLoading,
  };
}

export type BuilderPickers = ReturnType<typeof useBuilderPickers>;
