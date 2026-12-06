import { isJsonObject } from "@/lib/utils";

import type {
  FormAfterSubmit,
  FormAppearance,
  FormBg,
  FormButton,
  FormCompletion,
  FormCorners,
  FormDisplaySettings,
  FormMeta,
  FormTiming,
  FormTrigger,
} from "../contracts";
import type {
  FormStyleId,
  FormSurface,
  FormTemplateId,
} from "../forms.catalog";

/** Sensible defaults for a form's hosted-page presentation. */
export const DEFAULT_DISPLAY: Required<FormDisplaySettings> = {
  brandName: "",
  headline: "Join the waitlist",
  description: "Connect your wallet and link an email to claim your spot.",
  submitLabel: "Verify & join",
  consentLabel:
    "I agree to receive updates and consent to linking my wallet to my contact details. I can unsubscribe any time.",
  successMessage: "You're in - watch your inbox for what's next.",
  accent: "#f97316",
  showZkNote: true,
};

/** Read display settings out of `form.settings.display`, filling defaults. */
export function readDisplaySettings(
  settings: Record<string, unknown> | undefined
): Required<FormDisplaySettings> {
  const display =
    settings && isJsonObject(settings.display) ? settings.display : {};
  const pickStr = (k: keyof FormDisplaySettings, fallback: string) =>
    typeof display[k] === "string" && (display[k] as string).length > 0
      ? (display[k] as string)
      : fallback;
  return {
    brandName: pickStr("brandName", DEFAULT_DISPLAY.brandName),
    headline: pickStr("headline", DEFAULT_DISPLAY.headline),
    description: pickStr("description", DEFAULT_DISPLAY.description),
    submitLabel: pickStr("submitLabel", DEFAULT_DISPLAY.submitLabel),
    consentLabel: pickStr("consentLabel", DEFAULT_DISPLAY.consentLabel),
    successMessage: pickStr("successMessage", DEFAULT_DISPLAY.successMessage),
    accent: pickStr("accent", DEFAULT_DISPLAY.accent),
    showZkNote:
      typeof display.showZkNote === "boolean"
        ? display.showZkNote
        : DEFAULT_DISPLAY.showZkNote,
  };
}

/** Merge edited display settings back into the opaque settings blob. */
export function writeDisplaySettings(
  settings: Record<string, unknown> | undefined,
  display: FormDisplaySettings
): Record<string, unknown> {
  return { ...(settings ?? {}), display: { ...display } };
}

export const DEFAULT_TIMING: FormTiming = {
  pages: "All pages",
  trigger: "load",
  delay: 5,
  scroll: 50,
  freq: "Once per visitor",
};

export const DEFAULT_APPEARANCE: FormAppearance = {
  accent: "#FF6828",
  bg: "dark",
  corners: "md",
  button: "solid",
  hero: false,
};

export const DEFAULT_AFTER_SUBMIT: FormAfterSubmit = {
  onCompletion: "message",
  redirectUrl: "",
  enrolAutomation: false,
  automationId: null,
  automationName: null,
};

export const DEFAULT_META: FormMeta = {
  style: "inline",
  template: null,
  type: "identity",
  surface: "widget",
  timing: { ...DEFAULT_TIMING },
  appearance: { ...DEFAULT_APPEARANCE },
  afterSubmit: { ...DEFAULT_AFTER_SUBMIT },
  // Confirmed opt-in is ON by default (matches the backend default). Withheld
  // membership until the subscriber clicks the confirmation link is the only
  // pre-send proof a mailbox is real on accept-all providers, so it protects
  // sender reputation. Users can still turn it off in the builder.
  doubleOptIn: true,
  steps: 1,
};

const STYLE_IDS = new Set<FormStyleId>([
  "inline",
  "popup",
  "hellobar",
  "slidein",
  "hosted",
]);
const TEMPLATE_IDS = new Set<FormTemplateId>([
  "basic",
  "waitlist",
  "connect",
  "airdrop",
  "newsletter",
]);
const TRIGGERS = new Set<FormTrigger>(["load", "delay", "scroll", "exit"]);
const BGS = new Set<FormBg>(["surface", "tint", "dark"]);
const CORNERS = new Set<FormCorners>(["sharp", "md", "pill"]);
const BUTTONS = new Set<FormButton>(["solid", "outline"]);
const COMPLETIONS = new Set<FormCompletion>(["message", "redirect", "reveal"]);

const pickStr = (v: unknown, fallback: string) =>
  typeof v === "string" && v.length > 0 ? v : fallback;
const pickNum = (v: unknown, fallback: number) =>
  typeof v === "number" ? v : fallback;
const pickBool = (v: unknown, fallback: boolean) =>
  typeof v === "boolean" ? v : fallback;

/** Read form meta out of `form.settings.meta`, filling defaults. */
export function readFormMeta(
  settings: Record<string, unknown> | undefined
): FormMeta {
  const meta = settings && isJsonObject(settings.meta) ? settings.meta : {};
  const style = STYLE_IDS.has(meta.style as FormStyleId)
    ? (meta.style as FormStyleId)
    : DEFAULT_META.style;
  const surface: FormSurface =
    meta.surface === "hosted" || meta.surface === "widget"
      ? meta.surface
      : style === "hosted"
        ? "hosted"
        : "widget";
  const rawTiming = isJsonObject(meta.timing) ? meta.timing : {};
  const rawApp = isJsonObject(meta.appearance) ? meta.appearance : {};
  const rawAfter = isJsonObject(meta.afterSubmit) ? meta.afterSubmit : {};
  return {
    style,
    template: TEMPLATE_IDS.has(meta.template as FormTemplateId)
      ? (meta.template as FormTemplateId)
      : null,
    type: meta.type === "lead" ? "lead" : "identity",
    surface,
    timing: {
      pages: pickStr(rawTiming.pages, DEFAULT_TIMING.pages),
      trigger: TRIGGERS.has(rawTiming.trigger as FormTrigger)
        ? (rawTiming.trigger as FormTrigger)
        : DEFAULT_TIMING.trigger,
      delay: pickNum(rawTiming.delay, DEFAULT_TIMING.delay),
      scroll: pickNum(rawTiming.scroll, DEFAULT_TIMING.scroll),
      freq: pickStr(rawTiming.freq, DEFAULT_TIMING.freq),
    },
    appearance: {
      accent: pickStr(rawApp.accent, DEFAULT_APPEARANCE.accent),
      bg: BGS.has(rawApp.bg as FormBg)
        ? (rawApp.bg as FormBg)
        : DEFAULT_APPEARANCE.bg,
      corners: CORNERS.has(rawApp.corners as FormCorners)
        ? (rawApp.corners as FormCorners)
        : DEFAULT_APPEARANCE.corners,
      button: BUTTONS.has(rawApp.button as FormButton)
        ? (rawApp.button as FormButton)
        : DEFAULT_APPEARANCE.button,
      hero: pickBool(rawApp.hero, DEFAULT_APPEARANCE.hero),
    },
    afterSubmit: {
      onCompletion: COMPLETIONS.has(rawAfter.onCompletion as FormCompletion)
        ? (rawAfter.onCompletion as FormCompletion)
        : DEFAULT_AFTER_SUBMIT.onCompletion,
      redirectUrl: pickStr(
        rawAfter.redirectUrl,
        DEFAULT_AFTER_SUBMIT.redirectUrl
      ),
      enrolAutomation: pickBool(
        rawAfter.enrolAutomation,
        DEFAULT_AFTER_SUBMIT.enrolAutomation
      ),
      automationId:
        typeof rawAfter.automationId === "string"
          ? rawAfter.automationId
          : null,
      automationName:
        typeof rawAfter.automationName === "string"
          ? rawAfter.automationName
          : null,
    },
    doubleOptIn: pickBool(meta.doubleOptIn, DEFAULT_META.doubleOptIn),
    steps: Math.max(1, Math.round(pickNum(meta.steps, DEFAULT_META.steps))),
  };
}

/** Merge edited form meta back into the opaque settings blob. */
export function writeFormMeta(
  settings: Record<string, unknown> | undefined,
  meta: FormMeta
): Record<string, unknown> {
  return {
    ...(settings ?? {}),
    meta: {
      ...meta,
      timing: { ...meta.timing },
      appearance: { ...meta.appearance },
      afterSubmit: { ...meta.afterSubmit },
    },
  };
}
