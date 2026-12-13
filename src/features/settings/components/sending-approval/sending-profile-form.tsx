"use client";

import { useId } from "react";

import MonthlyVolumeField from "./profile-form/monthly-volume-field";
import OptInField from "./profile-form/opt-in-field";
import ProfileFormFooter from "./profile-form/profile-form-footer";
import ProjectTypeField from "./profile-form/project-type-field";
import SampleEmailField from "./profile-form/sample-email-field";
import WebsiteField from "./profile-form/website-field";
import type { SendingApproval } from "@/settings/contracts";
import { useSendingProfileForm } from "@/settings/hooks/use-sending-profile-form";

export interface SendingProfileFormProps {
  approval: SendingApproval;
  canEdit: boolean;
}

/**
 * The sending profile we review before lifting the daily limit. Saving
 * submits it: a rejected workspace goes back to pending review. Only owners
 * and admins can save (the backend enforces it; `canEdit` hides the button).
 */
export function SendingProfileForm({
  approval,
  canEdit,
}: SendingProfileFormProps) {
  const id = useId();
  const { draft, errors, canSave, saving, setField, submit } =
    useSendingProfileForm({ approval, canEdit });
  const disabled = !canEdit;

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <WebsiteField
          id={`${id}-site`}
          value={draft.website}
          error={errors.website}
          disabled={disabled}
          onChange={setField}
        />
        <ProjectTypeField
          id={`${id}-type`}
          value={draft.projectType}
          disabled={disabled}
          onChange={setField}
        />
      </div>
      <OptInField
        id={`${id}-optin`}
        value={draft.optInSource}
        error={errors.optInSource}
        disabled={disabled}
        onChange={setField}
      />
      <SampleEmailField
        id={`${id}-sample`}
        mode={draft.sampleMode}
        designId={draft.sampleDesignId}
        html={draft.sampleHtml}
        hasSampleHtml={approval.profile.hasSampleHtml}
        disabled={disabled}
        onChange={setField}
      />
      <MonthlyVolumeField
        id={`${id}-vol`}
        value={draft.expectedMonthlyVolume}
        error={errors.expectedMonthlyVolume}
        disabled={disabled}
        onChange={setField}
      />
      <ProfileFormFooter
        canEdit={canEdit}
        canSave={canSave}
        saving={saving}
        rejected={approval.status === "rejected"}
      />
    </form>
  );
}
