import {
  EMPTY_PROFILE_FORM,
  ZK_INTEGRATION_PREFERENCE_ID,
} from "@/settings/constants/profile-details";
import type { ProfileDetailsFormState } from "@/settings/types/profile-form";
import type {
  UserProfileData,
  UserProfilePreferenceField,
} from "@/settings/types/user-profile";

/** The form values a loaded profile starts from. */
export function profileFormFromData(
  data: UserProfileData | undefined
): ProfileDetailsFormState {
  if (!data) return EMPTY_PROFILE_FORM;
  return {
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    timezone: data.timezone,
    zkIntegration:
      data.preferences.find((item) => item.id === ZK_INTEGRATION_PREFERENCE_ID)
        ?.value ?? false,
    preferences: data.preferences.filter(
      (item) => item.id !== ZK_INTEGRATION_PREFERENCE_ID
    ),
  };
}

/** The `PUT /user/profile` body for the form values. */
export function buildProfilePayload(
  values: ProfileDetailsFormState
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    name: `${values.firstName} ${values.lastName}`.trim(),
    timezone: values.timezone,
    zkIntegration: values.zkIntegration,
    zk_integration: values.zkIntegration,
  };
  for (const preference of values.preferences) {
    if (preference.payloadKey) {
      payload[preference.payloadKey] = preference.value;
    }
  }
  return payload;
}

/** A copy of the preferences with one switched. Unknown ids change nothing. */
export function withPreferenceValue(
  preferences: UserProfilePreferenceField[],
  id: UserProfilePreferenceField["id"],
  value: boolean
): UserProfilePreferenceField[] {
  return preferences.map((item) =>
    item.id === id ? { ...item, value } : item
  );
}

export const fullNameLabel = (fullName: unknown): string =>
  typeof fullName === "string" && fullName.trim().length > 0 ? fullName : "-";

export const emailLabel = (email: string): string => email || "-";

/** The timezone to show, or `null` when unknown (render `NoValue`, never a guess). */
export const timezoneLabel = (timezone: unknown): string | null =>
  typeof timezone === "string" && timezone.trim().length > 0 ? timezone : null;
