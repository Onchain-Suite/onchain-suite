/** Version stamped on every tracked event and on completion. */
export const FLOW_VERSION = "onboarding-guided-v2";

/** Past the end of any flow: the clamped position lands on the plan. */
export const LAST_STEP = 99;

/** Cookie lifetime for the onboarding markers: one year. */
export const ONBOARDING_COOKIE_MAX_AGE = 31536000;

export const ONBOARDING_COMPLETE_COOKIE = "onchain.onboardingComplete";
export const SELECTED_ORG_COOKIE = "onchain.selectedOrgId";
export const DURATION_SECONDS_COOKIE = "onchain.onboarding_duration_seconds";
export const DURATION_FORMATTED_COOKIE =
  "onchain.onboarding_duration_formatted";

export const DURATION_SECONDS_STORAGE_KEY =
  "onchain.onboarding.durationSeconds";
export const DURATION_FORMATTED_STORAGE_KEY =
  "onchain.onboarding.durationFormatted";

/** Percentage reported when the project step completes (of two backend steps). */
export const PROJECT_STEP_COMPLETION_PERCENTAGE = 50;
