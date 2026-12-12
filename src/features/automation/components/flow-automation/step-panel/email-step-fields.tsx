"use client";

import type { PropertySelectOption } from "../property-select";
import { EmailSenderField } from "./email-step/email-sender-field";
import { EmailSourceField } from "./email-step/email-source-field";
import { TextField } from "./panel-ui";
import { PasteHtmlDialog } from "./paste-html-dialog";
import { useEmailStepFields } from "@/automation/hooks/use-email-step-fields";
import type {
  EmailStepPatch,
  EmailStepValues,
} from "@/automation/types/email-step";

export type {
  EmailSource,
  EmailStepPatch,
  EmailStepValues,
} from "@/automation/types/email-step";
export { emailSourceOf } from "@/automation/utils/email-source";

export interface EmailStepFieldsProps {
  values: EmailStepValues;
  templateOptions: PropertySelectOption[];
  senderOptions: PropertySelectOption[];
  sendersLoading: boolean;
  noVerifiedSender: boolean;
  opening: boolean;
  onTemplate: (templateId: string) => void;
  onChange: (patch: EmailStepPatch) => void;
  onSender: (email: string) => void;
  onOpenBuilder: () => void;
}

/**
 * Send an email, after the reference: subject and preview text, then the
 * email itself, made one of three ways, then who it is sent as.
 *
 * All three ways end in what the runtime reads: written in the editor or
 * picked from saved emails, it is a `templateId`; pasted, it is the `body`.
 */
export function EmailStepFields(props: EmailStepFieldsProps) {
  const { values, onChange, onOpenBuilder } = props;
  const model = useEmailStepFields({ values, onChange, onOpenBuilder });
  return (
    <>
      <TextField
        label="Subject line"
        value={values.subject}
        onChange={(subject) => onChange({ subject })}
        placeholder="Welcome to Acme"
      />
      <TextField
        label="Preview text"
        optional
        value={values.previewText}
        onChange={(previewText) => onChange({ previewText })}
        placeholder="The grey line after the subject"
      />
      <EmailSourceField
        values={values}
        model={model}
        templateOptions={props.templateOptions}
        opening={props.opening}
        onTemplate={props.onTemplate}
        onOpenBuilder={onOpenBuilder}
      />
      <EmailSenderField
        value={values.sender}
        options={props.senderOptions}
        loading={props.sendersLoading}
        noVerifiedSender={props.noVerifiedSender}
        onSender={props.onSender}
      />
      <PasteHtmlDialog
        open={model.pasting}
        initial={values.body}
        onClose={model.closePaste}
        onSave={model.savePasted}
      />
      <PasteHtmlDialog.Preview
        open={model.previewing}
        html={values.body}
        onClose={model.closePreview}
      />
    </>
  );
}
