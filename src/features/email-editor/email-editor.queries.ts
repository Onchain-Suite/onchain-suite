import { queryOptions } from "@tanstack/react-query";

import { extractEmailContent } from "@/lib/utils";

import type {
  EmailSource,
  UseEmailSourceParams,
} from "./hooks/use-email-source";
import { loadDesign } from "./utils/load-design";
import { campaignsService } from "@/campaigns";
import { templatesService } from "@/templates";

interface HasContentParams {
  html?: string;
  json?: unknown;
}

const hasContent = (c: HasContentParams) =>
  !!c.html?.trim() || (c.json !== null && c.json !== undefined);

export const emailEditorKeys = {
  all: ["email-editor"] as const,
  source: (campaignId: string, templateId?: string, orgId?: string) =>
    [
      "email-editor",
      "source",
      campaignId,
      templateId ?? "",
      orgId ?? "",
    ] as const,
};

export const emailEditorQueries = {
  /**
   * What the editor opens with. Opened once per visit: a refetch would replace
   * what is being edited. Gate with `enabled` at the call site.
   */
  source: ({ campaignId, templateId, orgId }: UseEmailSourceParams) =>
    queryOptions({
      queryKey: emailEditorKeys.source(campaignId, templateId, orgId),
      staleTime: Infinity,
      gcTime: 0,
      queryFn: async (): Promise<EmailSource> => {
        const campaign = () =>
          campaignsService
            .getEditorContent(campaignId, orgId)
            .then(extractEmailContent);
        const template = () =>
          templateId
            ? templatesService.get(templateId, orgId).then(extractEmailContent)
            : Promise.resolve({});
        const [first, meta] = await Promise.all([
          templateId ? template() : campaign(),
          campaignsService.getContent(campaignId, orgId).catch(() => null),
        ]);
        const content = hasContent(first)
          ? first
          : await (templateId ? campaign() : template()).catch(() => ({}));
        return {
          design: loadDesign(content),
          preheader:
            typeof meta?.previewText === "string" ? meta.previewText : "",
        };
      },
    }),
};
