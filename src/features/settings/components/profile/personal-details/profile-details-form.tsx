"use client";

import { Tick02Icon } from "@hugeicons/core-free-icons";
import { motion } from "motion/react";
import { useId } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import ProfileNameFields from "./profile-name-fields";
import ProfilePreferenceFields from "./profile-preference-fields";
import ProfileTimezoneField from "./profile-timezone-field";
import type { ProfileDetails } from "@/settings/hooks/use-profile-details";
import { fadeInUp } from "@/settings/utils";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");

interface ProfileDetailsFormProps {
  details: ProfileDetails;
}

const ProfileDetailsForm = ({ details }: ProfileDetailsFormProps) => {
  const { values } = details;
  const emailId = useId();

  return (
    <form onSubmit={details.submit}>
      <motion.div variants={fadeInUp} className="space-y-6">
        <ProfileNameFields
          firstName={values.firstName}
          lastName={values.lastName}
          error={details.nameError}
          onChange={details.setName}
        />

        <div className="space-y-3">
          <Label
            htmlFor={emailId}
            className="text-sm font-medium text-foreground"
          >
            Email address
          </Label>
          <Input
            id={emailId}
            type="email"
            value={values.email}
            disabled
            className="h-12 border-border/80 bg-muted/50 text-muted-foreground"
          />
        </div>

        <ProfileTimezoneField
          value={values.timezone}
          timezones={details.timezones}
          loading={details.timezonesLoading}
          onChange={details.setTimezone}
        />

        <ProfilePreferenceFields
          preferences={values.preferences}
          zkIntegration={values.zkIntegration}
          onPreferenceChange={details.setPreference}
          onZkIntegrationChange={details.setZkIntegration}
        />

        <div className="flex justify-end gap-3 border-t border-border/40 pt-4">
          <Button type="button" variant="ghost" onClick={details.cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={details.saving} className="gap-2">
            <CheckIcon className="h-4 w-4" aria-hidden="true" />
            {details.saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </motion.div>
    </form>
  );
};

export default ProfileDetailsForm;
