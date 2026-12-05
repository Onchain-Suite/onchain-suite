"use client";

import { useEffect } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import type { VerifiedSenderOption } from "@/campaigns/components/campaign-form/email-message-form";
import type { CampaignFormData } from "@/campaigns/validations";

/**
 * Keep derived form defaults in step with the outside world: the default
 * verified sender, the sender-identity link and the org timezone. Mounted in a
 * leaf so the field watches it needs never re-render the page.
 */
export function useFormDefaultsSync(
  form: UseFormReturn<CampaignFormData>,
  verifiedSenderIdentities: VerifiedSenderOption[],
  activeTimezone: string
): void {
  useEffect(() => {
    const currentSenderEmail = (form.getValues("senderEmail") ?? "").trim();
    if (currentSenderEmail.length > 0) return;
    if (verifiedSenderIdentities.length === 0) return;

    const preferredSender =
      verifiedSenderIdentities.find((identity) => identity.isDefault) ??
      verifiedSenderIdentities[0];
    if (!preferredSender) return;

    form.setValue("senderEmail", preferredSender.email, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: true,
    });

    // Set the LINK, never copy the name. Copying is what made sender_name a
    // dead snapshot: it happened once here and nothing refreshed it, so a
    // correction in Settings never reached the campaign. An empty name means
    // "inherit", which is resolved fresh on every render.
    form.setValue("senderIdentityId", preferredSender.id, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: true,
    });
  }, [form, verifiedSenderIdentities]);

  // Re-link a verified sender whose ADDRESS survived a round-trip but whose
  // identity LINK did not. The email editor flush persists `senderEmail` without
  // `senderIdentityId`, so on return the "Send as" dropdown still shows the
  // sender (it matches purely by address) while the link is gone. The schema
  // only waives the sender NAME when the link is present, so without this,
  // Continue fails validation on a blank name - and the offending field sits
  // below the fold, so the button just reads as dead. Matching by address is
  // safe: the dropdown already treats this identity as the selected one.
  const watchedSenderEmail = useWatch({
    control: form.control,
    name: "senderEmail",
  });
  const watchedSenderIdentityId = useWatch({
    control: form.control,
    name: "senderIdentityId",
  });
  useEffect(() => {
    if (verifiedSenderIdentities.length === 0) return;
    const email = (watchedSenderEmail ?? "").trim().toLowerCase();
    if (!email) return;
    const link = (watchedSenderIdentityId ?? "").toString().trim();
    if (link) return;
    const match = verifiedSenderIdentities.find(
      (identity) => identity.email.toLowerCase() === email
    );
    if (!match) return;
    form.setValue("senderIdentityId", match.id, {
      shouldDirty: false,
      shouldValidate: true,
    });
  }, [
    form,
    verifiedSenderIdentities,
    watchedSenderEmail,
    watchedSenderIdentityId,
  ]);

  useEffect(() => {
    const current = form.getValues("timezone");
    if (current === activeTimezone) return;
    form.setValue("timezone", activeTimezone, {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: false,
    });
  }, [activeTimezone, form]);
}
