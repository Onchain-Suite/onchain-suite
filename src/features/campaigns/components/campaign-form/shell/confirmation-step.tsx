"use client";

import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { ConfirmationPage } from "@/campaigns/components/campaign-form/campaign-confirmation";
import type { CampaignFormData } from "@/campaigns/validations";

interface ConfirmationStepProps {
  form: UseFormReturn<CampaignFormData>;
}

/** The "done" screen, fed the schedule the campaign was sent with. */
export function ConfirmationStep({ form }: ConfirmationStepProps) {
  const [sendOption, scheduleDate, scheduleTime, timezone] = useWatch({
    control: form.control,
    name: ["sendOption", "scheduleDate", "scheduleTime", "timezone"],
  });
  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-border bg-card shadow-sm transition-all duration-300">
        <ConfirmationPage
          sendOption={sendOption}
          scheduleDate={scheduleDate}
          scheduleTime={scheduleTime}
          timezone={timezone}
        />
      </div>
    </div>
  );
}
