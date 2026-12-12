import { memo } from "react";

import { Field } from "../panel-ui";
import { EmailChangeLink } from "./email-change-link";
import { Square3Stack3DIcon } from "./email-icons";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/automation/components/flow-automation/property-select";

export interface SavedEmailCardProps {
  templateId: string;
  templateOptions: PropertySelectOption[];
  onTemplate: (templateId: string) => void;
  onClear: () => void;
}

/** A saved email picked from the org's templates. */
export const SavedEmailCard = memo(function SavedEmailCard({
  templateId,
  templateOptions,
  onTemplate,
  onClear,
}: SavedEmailCardProps) {
  return (
    <Field label="The email" action={<EmailChangeLink onClick={onClear} />}>
      <div className="abp-mail">
        <div className="abp-mail__row">
          <span className="abp-mail__ic">
            <Square3Stack3DIcon aria-hidden="true" />
          </span>
          <span className="abp-mail__meta">
            <b>Saved email</b>
            <PropertySelect
              value={templateId}
              options={templateOptions}
              onChange={onTemplate}
              placeholder="Choose…"
            />
          </span>
        </div>
      </div>
    </Field>
  );
});
