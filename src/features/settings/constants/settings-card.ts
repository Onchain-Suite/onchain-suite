export type StatusPillTone = "success" | "pending" | "danger" | "neutral";

/** Pill colours per tone, all from semantic tokens. */
export const STATUS_PILL_TONE_CLASS: Record<StatusPillTone, string> = {
  success: "bg-success-bg text-success ring-success/20",
  pending: "bg-warning-bg text-warning ring-warning/20",
  danger: "bg-error-bg text-error ring-error/20",
  neutral: "bg-muted text-muted-foreground ring-border",
};

export type StepperStepState = "done" | "active" | "upcoming";

/** Classes for the numbered badge of each stepper state. */
export const STEPPER_BADGE_CLASS: Record<StepperStepState, string> = {
  done: "border-primary bg-primary text-primary-foreground",
  active: "border-primary/60 bg-primary/15 text-link",
  upcoming: "border-border text-muted-foreground",
};

/** Classes for the label of each stepper state. */
export const STEPPER_LABEL_CLASS: Record<StepperStepState, string> = {
  done: "font-medium text-foreground",
  active: "font-medium text-foreground",
  upcoming: "text-muted-foreground",
};

/** A usage bar at or past this percent turns to the warning colour. */
export const USAGE_NEAR_LIMIT_PERCENT = 90;
