import type { UserProfilePreferenceField } from "./user-profile";

/** The editable shape of the profile details form. */
export interface ProfileDetailsFormState {
  email: string;
  firstName: string;
  lastName: string;
  timezone: string;
  zkIntegration: boolean;
  preferences: UserProfilePreferenceField[];
}

export type ProfileNameField = "firstName" | "lastName";
