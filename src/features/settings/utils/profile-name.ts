import { PROFILE_NAME_ERROR } from "@/settings/constants/profile-details";
import type { ProfileDetailsFormState } from "@/settings/types/profile-form";

/**
 * The profile name is first + last, so at least one part must have a
 * non-blank character. Returns the error text, or `undefined` when valid.
 */
export function validateProfileName(
  values: Pick<ProfileDetailsFormState, "firstName" | "lastName">
): string | undefined {
  const blank = !values.firstName.trim() && !values.lastName.trim();
  return blank ? PROFILE_NAME_ERROR : undefined;
}
