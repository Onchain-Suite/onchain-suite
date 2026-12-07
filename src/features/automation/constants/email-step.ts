import type { EmailChoice } from "@/automation/types/email-step";

/** The thumbnail's scale before the box is measured; the email is 600px wide. */
export const EMAIL_THUMB_INITIAL_SCALE = 0.45;
/** The width an email is designed at, in px. */
export const EMAIL_DESIGN_WIDTH = 600;

/** The three ways to make an email, in display order (icons live with the picker). */
export const EMAIL_CHOICES: readonly EmailChoice[] = [
  { v: "write", label: "Write it here", sub: "Design it in the email editor" },
  { v: "saved", label: "Use a saved email", sub: "One you already made" },
  { v: "html", label: "Paste HTML", sub: "Designed somewhere else" },
];
