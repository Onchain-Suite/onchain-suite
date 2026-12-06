import { memo } from "react";

import { Input } from "@/components/ui/input";

import { Field } from "./field";
import { Pick } from "./pick";
import { Section } from "./section";
import { JOB_POSITION_OPTIONS } from "@/channels/constants/sms-registration";
import type { SmsA2pSubmission } from "@/integrations";

interface RepresentativeSectionProps {
  representative: SmsA2pSubmission["representative"];
  onChange: (patch: Partial<SmsA2pSubmission["representative"]>) => void;
}

export const RepresentativeSection = memo(function RepresentativeSection({
  representative,
  onChange,
}: RepresentativeSectionProps) {
  return (
    <Section title="Authorized representative">
      <Field label="First name" id="a2p-first">
        <Input
          id="a2p-first"
          value={representative.firstName}
          onChange={(e) => onChange({ firstName: e.target.value })}
        />
      </Field>
      <Field label="Last name" id="a2p-last">
        <Input
          id="a2p-last"
          value={representative.lastName}
          onChange={(e) => onChange({ lastName: e.target.value })}
        />
      </Field>
      <Field label="Email" id="a2p-rep-email">
        <Input
          id="a2p-rep-email"
          type="email"
          value={representative.email}
          onChange={(e) => onChange({ email: e.target.value })}
        />
      </Field>
      <Field label="Phone (with country code)" id="a2p-rep-phone">
        <Input
          id="a2p-rep-phone"
          placeholder="+1 415 555 2671"
          value={representative.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
        />
      </Field>
      <Field label="Title" id="a2p-title">
        <Input
          id="a2p-title"
          placeholder="Head of Growth"
          value={representative.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </Field>
      <Field label="Position" id="a2p-position">
        <Pick
          id="a2p-position"
          value={representative.jobPosition}
          onChange={(v) => onChange({ jobPosition: v })}
          options={JOB_POSITION_OPTIONS}
        />
      </Field>
    </Section>
  );
});
