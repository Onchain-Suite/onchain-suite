import type { ProfileDetailsFormState } from "@/settings/types/profile-form";

/** The form before the profile has loaded. */
export const EMPTY_PROFILE_FORM: ProfileDetailsFormState = {
  email: "",
  firstName: "",
  lastName: "",
  timezone: "",
  zkIntegration: false,
  preferences: [],
};

/** The preference that is edited as its own switch, not in the email list. */
export const ZK_INTEGRATION_PREFERENCE_ID = "zkIntegration";

export const PROFILE_TOASTS = {
  saved: "Profile updated successfully",
  failed: "Failed to update profile",
} as const;

export const PROFILE_LOAD_ERROR =
  "We couldn't load your live profile data right now. Please wait a moment and try again.";

export const PROFILE_NAME_ERROR = "Enter a first name or a last name";
