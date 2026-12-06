/**
 * Key for the signed-in user's profile. Keys only: the read is
 * `useUserProfile`, whose fetch needs the session user and timezone to
 * normalise the payload.
 */
export const userProfileKeys = {
  detail: () => ["settings", "profile"] as const,
};
