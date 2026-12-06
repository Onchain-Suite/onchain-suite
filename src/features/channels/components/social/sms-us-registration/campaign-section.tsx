import { memo } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

import { Field } from "./field";
import { Section } from "./section";
import { MAX_SAMPLES } from "@/channels/constants/sms-registration";
import type { SmsA2pSubmission } from "@/integrations";

interface CampaignSectionProps {
  campaign: SmsA2pSubmission["campaign"];
  brandType: SmsA2pSubmission["brandType"];
  onCampaignChange: (patch: Partial<SmsA2pSubmission["campaign"]>) => void;
  onBrandTypeChange: (brandType: SmsA2pSubmission["brandType"]) => void;
  onSampleChange: (index: number, value: string) => void;
  onAddSample: () => void;
}

export const CampaignSection = memo(function CampaignSection({
  campaign,
  brandType,
  onCampaignChange,
  onBrandTypeChange,
  onSampleChange,
  onAddSample,
}: CampaignSectionProps) {
  return (
    <Section title="Campaign">
      <Field label="What you'll send" id="a2p-desc" wide>
        <Textarea
          id="a2p-desc"
          rows={2}
          placeholder="Product updates, reward and governance alerts for Acme users who opted in."
          value={campaign.description}
          onChange={(e) => onCampaignChange({ description: e.target.value })}
        />
      </Field>
      <Field label="How people opt in" id="a2p-flow" wide>
        <Textarea
          id="a2p-flow"
          rows={2}
          placeholder="Users enter their number in Acme app settings, tick an unchecked consent box, then reply YES to our confirmation text."
          value={campaign.messageFlow}
          onChange={(e) => onCampaignChange({ messageFlow: e.target.value })}
        />
      </Field>
      {campaign.samples.map((sample, i) => (
        <Field
          // eslint-disable-next-line react/no-array-index-key -- samples are append-only (max 5) and never reordered
          key={i}
          label={`Sample message ${i + 1}`}
          id={`a2p-sample-${i}`}
          wide
        >
          <Textarea
            id={`a2p-sample-${i}`}
            rows={2}
            placeholder="Acme: your weekly rewards are ready at acme.xyz/rewards. Reply STOP to opt out."
            value={sample}
            onChange={(e) => onSampleChange(i, e.target.value)}
          />
        </Field>
      ))}
      {campaign.samples.length < MAX_SAMPLES ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="w-fit"
          onClick={onAddSample}
        >
          Add a sample
        </Button>
      ) : null}
      <div className="flex flex-wrap gap-x-4 gap-y-2 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={campaign.hasEmbeddedLinks}
            onCheckedChange={(on) =>
              onCampaignChange({ hasEmbeddedLinks: on === true })
            }
          />
          Messages include links
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={campaign.hasEmbeddedPhone}
            onCheckedChange={(on) =>
              onCampaignChange({ hasEmbeddedPhone: on === true })
            }
          />
          Messages include phone numbers
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={brandType === "STANDARD"}
            onCheckedChange={(on) =>
              onBrandTypeChange(on ? "STANDARD" : "LOW_VOLUME_STANDARD")
            }
          />
          Over 6,000 messages a day (standard brand, vetted)
        </label>
      </div>
    </Section>
  );
});
