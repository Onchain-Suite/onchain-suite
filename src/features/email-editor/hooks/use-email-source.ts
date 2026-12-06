"use client";

import { useQuery } from "@tanstack/react-query";

import { emailEditorQueries } from "../email-editor.queries";
import type { LoadedDesign } from "../utils/load-design";

export interface EmailSource {
  design: LoadedDesign;
  /** The campaign's preview text, shown as the preheader in Preview. */
  preheader: string;
}

export interface UseEmailSourceParams {
  campaignId: string;
  templateId?: string;
  orgId?: string;
}

/**
 * What the editor opens with. Editing a template opens that template's
 * design; otherwise the campaign's own. Either way, if the first source is
 * empty the other is tried, and the preview text loads alongside.
 */
export function useEmailSource({
  campaignId,
  templateId,
  orgId,
}: UseEmailSourceParams) {
  return useQuery({
    ...emailEditorQueries.source({ campaignId, templateId, orgId }),
    enabled: campaignId.length > 0,
  });
}
