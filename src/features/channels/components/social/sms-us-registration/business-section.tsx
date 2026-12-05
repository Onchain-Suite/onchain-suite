import { memo } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import { Field } from "./field";
import { Pick } from "./pick";
import { Section } from "./section";
import {
  BUSINESS_TYPE_OPTIONS,
  COMPANY_TYPE_OPTIONS,
  ID_TYPE_OPTIONS,
  INDUSTRY_OPTIONS,
  REGION_OPTIONS,
} from "@/channels/constants/sms-registration";
import type { SmsA2pSubmission } from "@/integrations";

interface BusinessSectionProps {
  business: SmsA2pSubmission["business"];
  email: string;
  onBusinessChange: (patch: Partial<SmsA2pSubmission["business"]>) => void;
  onEmailChange: (email: string) => void;
  onToggleRegion: (region: string, on: boolean) => void;
}

export const BusinessSection = memo(function BusinessSection({
  business,
  email,
  onBusinessChange,
  onEmailChange,
  onToggleRegion,
}: BusinessSectionProps) {
  return (
    <Section title="Business">
      <Field label="Legal business name" id="a2p-name">
        <Input
          id="a2p-name"
          value={business.name}
          onChange={(e) => onBusinessChange({ name: e.target.value })}
        />
      </Field>
      <Field label="Website" id="a2p-web">
        <Input
          id="a2p-web"
          placeholder="https://acme.xyz"
          value={business.websiteUrl}
          onChange={(e) => onBusinessChange({ websiteUrl: e.target.value })}
        />
      </Field>
      <Field label="Business type" id="a2p-type">
        <Pick
          id="a2p-type"
          value={business.type}
          onChange={(v) => onBusinessChange({ type: v })}
          options={BUSINESS_TYPE_OPTIONS}
        />
      </Field>
      <Field label="Industry" id="a2p-industry">
        <Pick
          id="a2p-industry"
          value={business.industry}
          onChange={(v) => onBusinessChange({ industry: v })}
          options={INDUSTRY_OPTIONS}
        />
      </Field>
      <Field label="Tax ID type" id="a2p-idtype">
        <Pick
          id="a2p-idtype"
          value={business.idType}
          onChange={(v) => onBusinessChange({ idType: v })}
          options={ID_TYPE_OPTIONS}
        />
      </Field>
      <Field label="Tax ID" id="a2p-id">
        <Input
          id="a2p-id"
          placeholder="12-3456789"
          value={business.idNumber}
          onChange={(e) => onBusinessChange({ idNumber: e.target.value })}
        />
      </Field>
      <Field label="Company type" id="a2p-company">
        <Pick
          id="a2p-company"
          value={business.companyType}
          onChange={(v) => onBusinessChange({ companyType: v })}
          options={COMPANY_TYPE_OPTIONS}
        />
      </Field>
      {business.companyType === "public" ? (
        <>
          <Field label="Stock exchange" id="a2p-exchange">
            <Input
              id="a2p-exchange"
              placeholder="NASDAQ"
              value={business.stockExchange ?? ""}
              onChange={(e) =>
                onBusinessChange({ stockExchange: e.target.value })
              }
            />
          </Field>
          <Field label="Ticker" id="a2p-ticker">
            <Input
              id="a2p-ticker"
              value={business.stockTicker ?? ""}
              onChange={(e) =>
                onBusinessChange({ stockTicker: e.target.value })
              }
            />
          </Field>
        </>
      ) : null}
      <fieldset className="space-y-1.5 sm:col-span-2">
        <legend className="text-sm font-medium">Where you operate</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {REGION_OPTIONS.map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={business.regions.includes(value)}
                onCheckedChange={(on) => onToggleRegion(value, on === true)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Contact email for the review" id="a2p-email">
        <Input
          id="a2p-email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
        />
      </Field>
    </Section>
  );
});
