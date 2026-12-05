"use client";

import type { UseFormReturn } from "react-hook-form";

import type { VerifiedSenderOption } from "@/campaigns/components/campaign-form/email-message-form";
import { useFormDefaultsSync } from "@/campaigns/hooks/use-form-defaults-sync";
import type { CampaignFormData } from "@/campaigns/validations";

interface FormDefaultsSyncProps {
  form: UseFormReturn<CampaignFormData>;
  verifiedSenderIdentities: VerifiedSenderOption[];
  activeTimezone: string;
}

/** Renders nothing: hosts the sender/timezone default effects in a leaf, so
 *  the field watches they need never re-render the page. */
export function FormDefaultsSync({
  form,
  verifiedSenderIdentities,
  activeTimezone,
}: FormDefaultsSyncProps) {
  useFormDefaultsSync(form, verifiedSenderIdentities, activeTimezone);
  return null;
}
