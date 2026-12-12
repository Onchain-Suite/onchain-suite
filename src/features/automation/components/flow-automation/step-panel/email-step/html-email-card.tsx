import { memo } from "react";

import { Field } from "../panel-ui";
import { EmailChangeLink } from "./email-change-link";
import { CodeBracketIcon } from "./email-icons";
import { EmailThumb } from "./email-thumb";
import { formatKb } from "@/automation/utils/email-source";

export interface HtmlEmailCardProps {
  body: string;
  onPaste: () => void;
  onPreview: () => void;
  onClear: () => void;
}

/** An email pasted as HTML: a thumbnail and its size, or a drop target. */
export const HtmlEmailCard = memo(function HtmlEmailCard({
  body,
  onPaste,
  onPreview,
  onClear,
}: HtmlEmailCardProps) {
  return (
    <Field label="The email" action={<EmailChangeLink onClick={onClear} />}>
      {body.trim() ? (
        <div className="abp-mail">
          <EmailThumb html={body} onOpen={onPreview} />
          <div className="abp-mail__row">
            <span className="abp-mail__ic">
              <CodeBracketIcon aria-hidden="true" />
            </span>
            <span className="abp-mail__meta">
              <b>Pasted HTML</b>
              <i>{formatKb(body)} · sent as written</i>
            </span>
          </div>
          <div className="abp-mail__acts">
            <button type="button" className="abp-btn" onClick={onPaste}>
              Replace
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="abp-drop" onClick={onPaste}>
          <CodeBracketIcon aria-hidden="true" />
          <b>Paste the email&apos;s HTML</b>
          <i>From Mailchimp, Figma, or any builder. 600px wide works best.</i>
        </button>
      )}
    </Field>
  );
});
