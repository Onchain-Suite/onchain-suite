"use client";

import { type SyntheticEvent, useMemo, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";
import { useTimezones } from "@/hooks/client/use-timezones";

import { useSaveUserProfile } from "@/settings/hooks/use-save-user-profile";
import { useUserProfile } from "@/settings/hooks/use-user-profile";
import type {
  ProfileDetailsFormState,
  ProfileNameField,
} from "@/settings/types/profile-form";
import type {
  UserProfileData,
  UserProfilePreferenceField,
} from "@/settings/types/user-profile";
import { getProfileCardView } from "@/settings/utils/profile-card-view";
import {
  profileFormFromData,
  withPreferenceValue,
} from "@/settings/utils/profile-details";
import { validateProfileName } from "@/settings/utils/profile-name";

/**
 * The open editor. It belongs to the profile it started from: when a save or
 * refetch brings a new profile, the edits are dropped and the form starts over
 * from it (derived in render, no effect).
 */
interface ProfileEdit {
  source: UserProfileData | undefined;
  values: ProfileDetailsFormState;
  /** Save was pressed with invalid values: from then on show the errors. */
  attempted: boolean;
}

/** Everything the profile details card reads and does. */
export function useProfileDetails() {
  const { items: timezones, loading: timezonesLoading } = useTimezones();
  const profileQuery = useUserProfile();
  const { data } = profileQuery;
  const [edit, setEdit] = useState<ProfileEdit | null>(null);

  const saved = useMemo(() => profileFormFromData(data), [data]);
  const values = edit && edit.source === data ? edit.values : saved;

  const save = useSaveUserProfile({ onSaved: () => setEdit(null) });

  const attempted = edit !== null && edit.source === data && edit.attempted;
  const nameError = validateProfileName(values);

  const change = (patch: Partial<ProfileDetailsFormState>) =>
    setEdit({ source: data, values: { ...values, ...patch }, attempted });

  const setName = useStableCallback((field: ProfileNameField, value: string) =>
    change({ [field]: value })
  );
  const setTimezone = useStableCallback((timezone: string) =>
    change({ timezone })
  );
  const setZkIntegration = useStableCallback((zkIntegration: boolean) =>
    change({ zkIntegration })
  );
  const setPreference = useStableCallback(
    (id: UserProfilePreferenceField["id"], value: boolean) =>
      change({
        preferences: withPreferenceValue(values.preferences, id, value),
      })
  );
  const startEditing = useStableCallback(() =>
    setEdit({ source: data, values: saved, attempted: false })
  );
  const cancel = useStableCallback(() => setEdit(null));
  const retry = useStableCallback(() => {
    profileQuery.refetch();
  });
  const submit = useStableCallback((e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (nameError) {
      setEdit({ source: data, values, attempted: true });
      return;
    }
    save.mutate(values);
  });

  return {
    view: getProfileCardView({
      isPending: profileQuery.isPending,
      isError: profileQuery.isError,
      isEditing: edit !== null,
    }),
    fullName: data?.fullName,
    saved,
    values,
    /** Set once Save was pressed while the name is blank; the save is blocked. */
    nameError: attempted ? nameError : undefined,
    timezones,
    timezonesLoading,
    saving: save.isPending,
    retry,
    startEditing,
    cancel,
    submit,
    setName,
    setTimezone,
    setZkIntegration,
    setPreference,
  };
}

export type ProfileDetails = ReturnType<typeof useProfileDetails>;
