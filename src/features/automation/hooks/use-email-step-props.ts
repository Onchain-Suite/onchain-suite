"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import type { EmailStepFieldsProps } from "@/automation/components/flow-automation/step-panel/email-step-fields";
import type { StepPanelModel } from "@/automation/types/builder";
import { buildSenderOptions } from "@/automation/utils/builder-options";
import { asString } from "@/automation/utils/coerce";
import {
  buildEmailStepValues,
  buildSenderPatch,
  buildTemplatePatch,
  senderEmailOf,
  toTemplateSelectOptions,
} from "@/automation/utils/email-step";

/** Everything the Send Email panel needs, from the step panel's model. */
export function useEmailStepProps(model: StepPanelModel): EmailStepFieldsProps {
  const { step, pickers, isNew, openingEmailBuilder, openEmailBuilder } = model;
  const { data } = step.selection;
  const { updateSelectedNodeData } = step;
  const { emailTemplateOptions, verifiedSenderIdentities } = pickers;

  const senderEmail = senderEmailOf(data);
  const template = useMemo(() => {
    const templateId = asString(data.templateId);
    return emailTemplateOptions.find((item) => item.id === templateId) ?? null;
  }, [emailTemplateOptions, data]);

  const senderOptions = useMemo(
    () => buildSenderOptions(verifiedSenderIdentities, senderEmail),
    [senderEmail, verifiedSenderIdentities]
  );

  return {
    values: buildEmailStepValues(data, template),
    templateOptions: toTemplateSelectOptions(emailTemplateOptions),
    senderOptions,
    sendersLoading: pickers.sendersLoading,
    noVerifiedSender: verifiedSenderIdentities.length === 0,
    opening: openingEmailBuilder,
    onTemplate: (next) => {
      const picked =
        emailTemplateOptions.find((item) => item.id === next) ?? null;
      updateSelectedNodeData(buildTemplatePatch(data, picked, next));
    },
    onChange: updateSelectedNodeData,
    onSender: (next) => updateSelectedNodeData(buildSenderPatch(data, next)),
    onOpenBuilder: () => {
      if (isNew) {
        // The editor attaches its design to a saved draft, so create one now
        // (lenient - no validation) rather than dead-ending. The page reloads
        // on the new id; reopen the builder then.
        toast.message(
          "Saving this automation as a draft first, then reopen the email builder."
        );
        model.onSaveDraft();
        return;
      }
      openEmailBuilder().catch(() => undefined);
    },
  };
}
