import { memo } from "react";

import { Field } from "../panel-ui";
import { EmailChangeLink } from "./email-change-link";
import { PencilSquareIcon } from "./email-icons";

export interface WrittenEmailCardProps {
  templateId: string;
  templateName: string;
  opening: boolean;
  onOpenBuilder: () => void;
  onClear: () => void;
}

/** Written in the editor: the editor saves it as a template on this step. */
export const WrittenEmailCard = memo(function WrittenEmailCard({
  templateId,
  templateName,
  opening,
  onOpenBuilder,
  onClear,
}: WrittenEmailCardProps) {
  return (
    <Field label="The email" action={<EmailChangeLink onClick={onClear} />}>
      {templateId ? (
        <div className="abp-mail">
          <div className="abp-mail__row">
            <span className="abp-mail__ic">
              <PencilSquareIcon aria-hidden="true" />
            </span>
            <span className="abp-mail__meta">
              <b>{templateName || "Written in the editor"}</b>
              <i>Saved as you go</i>
            </span>
          </div>
          <div className="abp-mail__acts">
            <button
              type="button"
              className="abp-btn"
              disabled={opening}
              onClick={onOpenBuilder}
            >
              <PencilSquareIcon aria-hidden="true" className="h-3.5 w-3.5" />
              {opening ? "Opening…" : "Edit the email"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="abp-drop"
          disabled={opening}
          onClick={onOpenBuilder}
        >
          <PencilSquareIcon aria-hidden="true" />
          <b>{opening ? "Opening the editor…" : "Write the email"}</b>
          <i>Opens the editor. It saves as you go.</i>
        </button>
      )}
    </Field>
  );
});
