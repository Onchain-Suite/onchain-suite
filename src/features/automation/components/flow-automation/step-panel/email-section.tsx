"use client";

import { EmailStepFields } from "./email-step-fields";
import { useEmailStepProps } from "@/automation/hooks/use-email-step-props";
import type { StepPanelModel } from "@/automation/types/builder";

export interface EmailSectionProps {
  model: StepPanelModel;
}

/** The Send Email step's settings. */
export function EmailSection({ model }: EmailSectionProps) {
  return <EmailStepFields {...useEmailStepProps(model)} />;
}
