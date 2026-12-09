import type { CardSpan } from "../components/analytics-card";

/** Bento column classes for a card's span. */
export const CARD_SPAN_CLASS: Record<`${CardSpan}`, string> = {
  "1": "an-b1",
  "2": "an-b2",
  full: "an-bfull",
};

/** Weeks the cohort grid shows. */
export const COHORT_WEEKS = 8;
