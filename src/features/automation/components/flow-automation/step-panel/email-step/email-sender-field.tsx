import { Field } from "../panel-ui";
import { PickField } from "../pick-field";
import { InformationCircleIcon } from "./email-icons";
import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";

export interface EmailSenderFieldProps {
  value: string;
  options: PropertySelectOption[];
  loading: boolean;
  noVerifiedSender: boolean;
  onSender: (email: string) => void;
}

/** Who the email is sent as, or the nudge to verify a domain first. */
export function EmailSenderField({
  value,
  options,
  loading,
  noVerifiedSender,
  onSender,
}: EmailSenderFieldProps) {
  if (noVerifiedSender && !loading) {
    return (
      <Field label="Send as">
        <p className="abp-note abp-note--warn">
          <InformationCircleIcon aria-hidden="true" />
          Verify a sending domain in Settings, then choose the address here.
          Until then it sends from the platform address.
        </p>
      </Field>
    );
  }
  return (
    <PickField
      label="Send as"
      value={value}
      options={options}
      onChange={onSender}
      placeholder={loading ? "Loading senders…" : "Organization default"}
    />
  );
}
