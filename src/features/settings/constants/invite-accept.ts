/** Invited members skip onboarding; mirror the server-side completion. */
export const ONBOARDING_COMPLETE_COOKIE = "onchain.onboardingComplete";
export const INVITE_COOKIE_MAX_AGE_S = 31_536_000; // one year

/** `POST /invites/{token}/accept` statuses meaning the link is dead. */
export const INVITE_INVALID_STATUSES = [400, 404, 410];
export const INVITE_ALREADY_ACCEPTED_STATUS = 409;

export const INVITE_INVALID_COPY = {
  title: "Invite link is invalid or expired",
  message:
    "This invitation is no longer valid. Ask an organization admin to send you a new invite email.",
};

export const INVITE_ALREADY_ACCEPTED_COPY = {
  title: "Invite already accepted",
  message:
    "This invitation has already been used. If that was you, you already have access - head to your dashboard.",
};

export const INVITE_FAILED_TITLE = "Couldn't accept the invite";
export const INVITE_FAILED_FALLBACK_MESSAGE =
  "Something went wrong while accepting the invitation. Please try the link again.";
