import { EmailSourcePicker } from "./email-source-picker";
import { HtmlEmailCard } from "./html-email-card";
import { SavedEmailCard } from "./saved-email-card";
import { WrittenEmailCard } from "./written-email-card";
import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import type { EmailStepModel } from "@/automation/hooks/use-email-step-fields";
import type { EmailStepValues } from "@/automation/types/email-step";

export interface EmailSourceFieldProps {
  values: EmailStepValues;
  model: EmailStepModel;
  templateOptions: PropertySelectOption[];
  opening: boolean;
  onTemplate: (templateId: string) => void;
  onOpenBuilder: () => void;
}

/** The email itself, as whichever of the three cards its source selects. */
export function EmailSourceField({
  values,
  model,
  templateOptions,
  opening,
  onTemplate,
  onOpenBuilder,
}: EmailSourceFieldProps) {
  switch (model.source) {
    case "":
      return <EmailSourcePicker onChoose={model.choose} />;
    case "saved":
      return (
        <SavedEmailCard
          templateId={values.templateId}
          templateOptions={templateOptions}
          onTemplate={onTemplate}
          onClear={model.clearSource}
        />
      );
    case "html":
      return (
        <HtmlEmailCard
          body={values.body}
          onPaste={model.openPaste}
          onPreview={model.openPreview}
          onClear={model.clearSource}
        />
      );
    default:
      return (
        <WrittenEmailCard
          templateId={values.templateId}
          templateName={values.templateName}
          opening={opening}
          onOpenBuilder={onOpenBuilder}
          onClear={model.clearSource}
        />
      );
  }
}
