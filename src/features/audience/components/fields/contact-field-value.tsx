import { memo } from "react";

import type { ContactFieldType, ContactFieldValue } from "@/audience/contracts";
import { displayFieldValue } from "@/audience/utils/contact-fields";

export interface ContactFieldValueTextProps {
  type: ContactFieldType;
  value: ContactFieldValue | undefined;
}

/**
 * A read-only field value: numbers locale-formatted in tabular figures,
 * booleans as Yes/No, dates in the viewer's locale, enums as a chip, and an
 * empty value as a muted dash.
 */
export const ContactFieldValueText = memo(function ContactFieldValueText({
  type,
  value,
}: ContactFieldValueTextProps) {
  const shown = displayFieldValue(type, value);
  switch (shown.kind) {
    case "empty":
      return <span className="text-muted-foreground">-</span>;
    case "number":
      return <span className="tabular-nums text-foreground">{shown.text}</span>;
    case "chip":
      return (
        <span className="inline-flex max-w-[12rem] truncate rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
          {shown.text}
        </span>
      );
    default:
      return (
        <span
          className="block max-w-[16rem] truncate text-foreground"
          title={shown.text}
        >
          {shown.text}
        </span>
      );
  }
});
