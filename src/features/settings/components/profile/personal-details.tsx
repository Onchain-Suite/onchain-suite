"use client";

import { Edit02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { SettingsCard } from "../settings-card";
import ProfileDetailsForm from "./personal-details/profile-details-form";
import ProfileDetailsSkeleton from "./personal-details/profile-details-skeleton";
import ProfileDetailsSummary from "./personal-details/profile-details-summary";
import ProfileLoadError from "./profile-load-error";
import { PROFILE_LOAD_ERROR } from "@/settings/constants/profile-details";
import { useProfileDetails } from "@/settings/hooks/use-profile-details";

const PencilIcon = hugeicon(Edit02Icon, "PencilIcon");

const PersonalDetails = () => {
  const details = useProfileDetails();
  const { view, saved } = details;

  return (
    <SettingsCard
      replayBlock
      title="Profile details"
      description="Your personal information"
      action={
        view === "summary" ? (
          <Button
            variant="outline"
            size="sm"
            onClick={details.startEditing}
            className="gap-2"
          >
            <PencilIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        ) : null
      }
    >
      {view === "loading" ? <ProfileDetailsSkeleton /> : null}
      {view === "error" ? (
        <ProfileLoadError
          message={PROFILE_LOAD_ERROR}
          onRetry={details.retry}
        />
      ) : null}
      {view === "editing" ? <ProfileDetailsForm details={details} /> : null}
      {view === "summary" ? (
        <ProfileDetailsSummary
          fullName={details.fullName}
          email={saved.email}
          timezone={saved.timezone}
          preferences={saved.preferences}
        />
      ) : null}
    </SettingsCard>
  );
};

export default PersonalDetails;
