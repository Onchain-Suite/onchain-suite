"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback, useMemo, useRef } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { extractEmailContent } from "@/lib/utils";

import {
  EmailMessageForm,
  type VerifiedSenderOption,
} from "./email-message-form";
import { TemplateSelector } from "./template-selector";
import { campaignsService } from "@/campaigns/campaigns.service";
import type { CampaignFormData } from "@/campaigns/validations";
import { extractTemplatePushContent, templatesService } from "@/templates";

export interface TemplateStepProps {
  form: UseFormReturn<CampaignFormData>;
  campaignId?: string;
  verifiedSenderIdentities: VerifiedSenderOption[];
  senderIdentitiesLoading: boolean;
  canSendEmail: boolean;
}

export const TemplateStep = memo(function TemplateStep({
  form,
  campaignId,
  verifiedSenderIdentities,
  senderIdentitiesLoading,
}: TemplateStepProps) {
  const router = useRouter();
  const channel = useWatch({ control: form.control, name: "channel" });
  // Guards against out-of-order writes when templates are selected in quick
  // succession - only the latest selection is applied to the campaign.
  const applyTemplateSeqRef = useRef(0);

  const normalizedCampaignId = useMemo(
    () => (campaignId && campaignId.trim().length > 0 ? campaignId.trim() : ""),
    [campaignId]
  );

  /**
   * The editor reads `?campaign=` and can render nothing without it - no id
   * means a dead "Missing campaign id." page. Previously the param was set
   * conditionally and we navigated anyway; refuse to leave instead, and say
   * why, so the user isn't dropped somewhere with no way forward.
   */
  const openEditor = useCallback(
    async (params: URLSearchParams) => {
      if (!normalizedCampaignId) {
        toast.error(
          "Add a campaign name first - the editor needs a saved campaign to attach the design to."
        );
        return;
      }
      // Flush the message fields to the draft BEFORE leaving for the editor.
      // Autosave only runs on a 15s interval, so a subject/preview typed just
      // before opening the builder would otherwise never persist - and the
      // return trip reloads the draft, restoring blank fields. Email only; push
      // carries its own composer and never opens this editor.
      if (form.getValues("channel") !== "in-app-push") {
        await campaignsService
          .updateContent(normalizedCampaignId, {
            subject: form.getValues("emailSubject") ?? "",
            previewText: form.getValues("previewText") ?? "",
            senderName: form.getValues("senderName") ?? "",
            senderEmail: form.getValues("senderEmail") ?? "",
            // Persist the sender-identity LINK too. Flushing name+address while
            // dropping the link is what left a returning draft "linkless": the
            // name stays blank (inherited) but the schema then treats it as a
            // required field, so Continue fails validation silently.
            senderIdentityId: form.getValues("senderIdentityId") ?? null,
            replyToEmail: form.getValues("useReplyTo")
              ? form.getValues("replyToEmail")
              : undefined,
          })
          .catch(() => undefined);
      }
      params.set("campaign", normalizedCampaignId);
      router.push(`/campaigns/editor?${params.toString()}`);
    },
    [normalizedCampaignId, router, form]
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          What are you sending?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Write the email and pick a template.
        </p>
      </div>

      {/* Forms are compact; the template gallery needs the room to render
          fitted thumbnails, so it gets the larger share. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.75fr)]">
        <div>
          <EmailMessageForm
            form={form}
            verifiedSenderIdentities={verifiedSenderIdentities}
            senderIdentitiesLoading={senderIdentitiesLoading}
          />
        </div>

        <div>
          <TemplateSelector
            form={form}
            channel={channel === "in-app-push" ? "in-app-push" : "email"}
            onUseTemplate={async (templateId, templateName) => {
              const clean = templateId.trim();
              form.setValue("selectedTemplate", clean, { shouldDirty: true });
              if (normalizedCampaignId && clean) {
                try {
                  // Load the template's content and persist it server-side so the
                  // embedded builder can seed its editor from the campaign (it
                  // reads content via the editor-session token, NOT the URL).
                  const full = await templatesService.get(clean);
                  const content = extractEmailContent(full);
                  await campaignsService.setTemplate(normalizedCampaignId, {
                    templateId: clean,
                  });
                  await campaignsService
                    .editorSaved(normalizedCampaignId, {
                      html: content.html,
                      json: content.json,
                      textVersion: content.textVersion,
                      assets: content.assets,
                    })
                    .catch(() => undefined);
                } catch (e: unknown) {
                  const message =
                    e instanceof Error ? e.message : "Failed to apply template";
                  toast.error(message);
                }
              }
              const params = new URLSearchParams();
              params.set(
                "returnTo",
                normalizedCampaignId
                  ? `/campaigns/new?campaign=${encodeURIComponent(normalizedCampaignId)}&step=2`
                  : "/campaigns/new?step=2"
              );
              if (clean) params.set("template", clean);
              if (templateName) params.set("templateName", templateName);
              const subject = form.getValues("emailSubject");
              if (subject) params.set("subject", subject);
              if (form.getValues("channel") === "in-app-push") {
                params.set("channel", "in-app-push");
              }
              openEditor(params);
            }}
            onEditTemplate={(templateId, templateName) => {
              const params = new URLSearchParams();
              const returnTo = normalizedCampaignId
                ? `/campaigns/new?campaign=${encodeURIComponent(normalizedCampaignId)}&step=2`
                : "/campaigns/new?step=2";
              params.set("returnTo", returnTo);
              params.set("template", templateId);
              if (templateName) params.set("templateName", templateName);
              const subject = form.getValues("emailSubject");
              if (subject) params.set("subject", subject);
              if (form.getValues("channel") === "in-app-push") {
                params.set("channel", "in-app-push");
              }
              openEditor(params);
            }}
            onSelectTemplate={async (templateId) => {
              if (!normalizedCampaignId) {
                // Was a silent no-op: the click appeared to do nothing at all.
                toast.error(
                  "Add a campaign name first - the template needs a saved campaign to apply to."
                );
                return;
              }
              const clean = templateId.trim();
              if (!clean) return;
              const seq = ++applyTemplateSeqRef.current;
              try {
                // Selecting a template must also replace the campaign's
                // stored content - setTemplate alone leaves the previously
                // saved design in place, so preview/send would still use the
                // old message.
                const full = await templatesService.get(clean);
                if (applyTemplateSeqRef.current !== seq) return;
                await campaignsService.setTemplate(normalizedCampaignId, {
                  templateId: clean,
                });
                if (applyTemplateSeqRef.current !== seq) return;

                // In-app templates carry { title, body, cta } instead of
                // html - save them as the campaign's push variant
                // (channelsContent.inapp), which send-inapp consumes.
                const push = extractTemplatePushContent(full);
                if (push) {
                  await campaignsService.setPushContent(
                    normalizedCampaignId,
                    push
                  );
                  return;
                }

                const content = extractEmailContent(full);
                await campaignsService.editorSaved(normalizedCampaignId, {
                  html: content.html,
                  json: content.json,
                  textVersion: content.textVersion,
                  assets: content.assets,
                });
              } catch (e: unknown) {
                const message =
                  e instanceof Error ? e.message : "Failed to apply template";
                toast.error(message);
              }
            }}
            onCreateEditor={(opts) => {
              const params = new URLSearchParams();
              const returnTo = normalizedCampaignId
                ? `/campaigns/new?campaign=${encodeURIComponent(normalizedCampaignId)}&step=2`
                : "/campaigns/new?step=2";
              params.set("returnTo", returnTo);

              const subject = form.getValues("emailSubject");
              const senderName = form.getValues("senderName");
              const senderEmail = form.getValues("senderEmail");

              if (subject) params.set("subject", subject);
              if (senderName) params.set("senderName", senderName);
              if (senderEmail) params.set("senderEmail", senderEmail);
              if (opts?.templateName)
                params.set("templateName", opts.templateName);

              if (form.getValues("channel") === "in-app-push") {
                params.set("channel", "in-app-push");
              }
              openEditor(params);
            }}
          />
        </div>
      </div>
    </div>
  );
});
