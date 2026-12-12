import type { SendingProfileDraft } from "@/settings/utils/sending-approval";

interface SampleModeOption {
  value: SendingProfileDraft["sampleMode"];
  label: string;
}

export const SAMPLE_MODE_OPTIONS: readonly SampleModeOption[] = [
  { value: "design", label: "A saved design" },
  { value: "html", label: "Paste HTML" },
];

export const OPT_IN_MAX_LENGTH = 2000;

export const SENDING_PROFILE_TOASTS = {
  savedIncomplete: "Saved. A few details are still missing.",
  submitted: "Sending profile submitted for review.",
} as const;
