import { memo } from "react";
import type { Control } from "react-hook-form";

import { AccentField } from "@/campaigns/components/campaign-form/in-app/accent-field";
import { CtaFields } from "@/campaigns/components/campaign-form/in-app/cta-fields";
import { DeliverySection } from "@/campaigns/components/campaign-form/in-app/delivery-section";
import { DismissibleField } from "@/campaigns/components/campaign-form/in-app/dismissible-field";
import { WatchedSelectField } from "@/campaigns/components/campaign-form/in-app/watched-select-field";
import {
  FREQUENCY_OPTIONS,
  TRIGGER_OPTIONS,
} from "@/campaigns/constants/in-app-message";
import type { InAppFieldSetter } from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

interface WebDeliveryFieldsProps {
  control: Control<CampaignFormData>;
  onSet: InAppFieldSetter;
}

/** Everything below the message for the SDK-rendered (non-mobile) placements. */
export const WebDeliveryFields = memo(function WebDeliveryFields({
  control,
  onSet,
}: WebDeliveryFieldsProps) {
  return (
    <>
      <CtaFields control={control} onSet={onSet} />
      <WatchedSelectField
        control={control}
        name="pushTrigger"
        label="When it fires"
        options={TRIGGER_OPTIONS}
        onSet={onSet}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <WatchedSelectField
          control={control}
          name="pushFrequency"
          label="Show"
          options={FREQUENCY_OPTIONS}
          onSet={onSet}
        />
        <AccentField control={control} onSet={onSet} />
      </div>
      <DismissibleField control={control} onSet={onSet} />
      <DeliverySection control={control} onSet={onSet} />
    </>
  );
});
