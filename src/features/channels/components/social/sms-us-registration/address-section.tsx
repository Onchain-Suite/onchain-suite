import { memo } from "react";

import { Input } from "@/components/ui/input";

import { Field } from "./field";
import { Section } from "./section";
import type { SmsA2pSubmission } from "@/integrations";

interface AddressSectionProps {
  address: SmsA2pSubmission["address"];
  onChange: (patch: Partial<SmsA2pSubmission["address"]>) => void;
}

export const AddressSection = memo(function AddressSection({
  address,
  onChange,
}: AddressSectionProps) {
  return (
    <Section title="Business address">
      <Field label="Street" id="a2p-street" wide>
        <Input
          id="a2p-street"
          value={address.street}
          onChange={(e) => onChange({ street: e.target.value })}
        />
      </Field>
      <Field label="City" id="a2p-city">
        <Input
          id="a2p-city"
          value={address.city}
          onChange={(e) => onChange({ city: e.target.value })}
        />
      </Field>
      <Field label="State or region" id="a2p-region">
        <Input
          id="a2p-region"
          value={address.region}
          onChange={(e) => onChange({ region: e.target.value })}
        />
      </Field>
      <Field label="Postal code" id="a2p-postal">
        <Input
          id="a2p-postal"
          value={address.postalCode}
          onChange={(e) => onChange({ postalCode: e.target.value })}
        />
      </Field>
      <Field label="Country" id="a2p-country">
        <Input
          id="a2p-country"
          maxLength={2}
          value={address.country}
          onChange={(e) => onChange({ country: e.target.value.toUpperCase() })}
        />
      </Field>
    </Section>
  );
});
