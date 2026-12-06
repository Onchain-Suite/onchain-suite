/** Length of a TOTP verification code. */
export const TOTP_CODE_LENGTH = 6;

export const TWO_FACTOR_ERRORS = {
  startWithoutPassword: "Failed to start 2FA setup",
  startWithPassword: "Couldn't start 2FA setup",
  verify: "That code didn't match. Try again.",
  codeTooShort: "Code must be 6 digits",
  disable: "Failed to disable 2FA",
} as const;

export const TWO_FACTOR_TOASTS = {
  enabled: "2FA enabled successfully",
  disabled: "2FA disabled",
} as const;

export const TWO_FACTOR_DESCRIPTIONS = {
  manage: "Manage your 2FA settings",
  setup: "Add an extra layer of security to your account",
} as const;

/** Slide/fade presets per step (hoisted so motion props stay referentially stable). */
export const STEP_MOTION = {
  rise: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  },
  slide: {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  },
  scale: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
  },
  riseNoExit: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
  },
} as const;

export const QR_SIZE = 160;
export const QR_STYLE = {
  height: "auto",
  maxWidth: "100%",
  width: "100%",
} as const;
