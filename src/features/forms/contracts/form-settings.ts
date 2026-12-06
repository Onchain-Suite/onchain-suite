// Display/meta settings stored under `form.settings` (opaque to the backend). Types only.
import type {
  FormCaptureType,
  FormStyleId,
  FormSurface,
  FormTemplateId,
} from "../forms.catalog";

/** Presentation config for the hosted form (stored under `settings.display`). */
export interface FormDisplaySettings {
  brandName?: string;
  headline?: string;
  description?: string;
  submitLabel?: string;
  consentLabel?: string;
  successMessage?: string;
  accent?: string;
  /** Show the "verified with a zero-knowledge proof" reassurance line. */
  showZkNote?: boolean;
}

/** When an overlay/hosted form appears (widget timing rules). */
export type FormTrigger = "load" | "delay" | "scroll" | "exit";

export interface FormTiming {
  /** Where the widget shows, e.g. "All pages" / "Homepage only". */
  pages: string;
  trigger: FormTrigger;
  /** Seconds, for the `delay` trigger. */
  delay: number;
  /** Percent, for the `scroll` trigger. */
  scroll: number;
  /** Frequency cap, e.g. "Once per visitor". */
  freq: string;
}

/** Presentation of the form card (theme, corners, button style, hero). */
export type FormBg = "surface" | "tint" | "dark";
export type FormCorners = "sharp" | "md" | "pill";
export type FormButton = "solid" | "outline";

export interface FormAppearance {
  accent: string;
  bg: FormBg;
  corners: FormCorners;
  button: FormButton;
  hero: boolean;
}

/** What happens after a visitor submits. */
export type FormCompletion = "message" | "redirect" | "reveal";

export interface FormAfterSubmit {
  onCompletion: FormCompletion;
  redirectUrl: string;
  enrolAutomation: boolean;
  automationId: string | null;
  automationName: string | null;
}

/**
 * Style/template/surface + behaviour that isn't a first-class backend field.
 * Stored under `settings.meta`; the backend round-trips it untouched.
 */
export interface FormMeta {
  style: FormStyleId;
  template: FormTemplateId | null;
  type: FormCaptureType;
  surface: FormSurface;
  timing: FormTiming;
  appearance: FormAppearance;
  afterSubmit: FormAfterSubmit;
  /** Lead forms only: send a confirmation email before subscribing. */
  doubleOptIn: boolean;
  /** How many steps the form has (>=1). Fields carry a 1-based `step`; this is
   *  persisted so a just-added, still-empty trailing step survives a save. */
  steps: number;
}
