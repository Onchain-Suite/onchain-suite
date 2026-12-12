import { memo } from "react";

import { Field } from "../panel-ui";
import { EMAIL_CHOICE_ICONS } from "./email-choice-icons";
import { ChevronRightIcon } from "./email-icons";
import { EMAIL_CHOICES } from "@/automation/constants/email-step";
import type { EmailSource } from "@/automation/types/email-step";

export interface EmailSourcePickerProps {
  onChoose: (source: EmailSource) => void;
}

/** The three ways to make the email, before one has been chosen. */
export const EmailSourcePicker = memo(function EmailSourcePicker({
  onChoose,
}: EmailSourcePickerProps) {
  return (
    <Field label="The email">
      <div
        className="abp-choices"
        role="group"
        aria-label="How to make the email"
      >
        {EMAIL_CHOICES.map((c) => {
          const Icon = EMAIL_CHOICE_ICONS[c.v];
          return (
            <button
              key={c.v}
              type="button"
              className="abp-choice"
              onClick={() => onChoose(c.v)}
            >
              <span className="abp-choice__ic">
                <Icon aria-hidden="true" />
              </span>
              <span className="abp-choice__txt">
                <b>{c.label}</b>
                <i>{c.sub}</i>
              </span>
              <ChevronRightIcon aria-hidden="true" className="abp-choice__go" />
            </button>
          );
        })}
      </div>
    </Field>
  );
});
