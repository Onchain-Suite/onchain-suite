import type { SendingProfileDraft } from "@/settings/utils/sending-approval";

/** Sets one field of the sending profile draft. */
export type SetDraftField = <K extends keyof SendingProfileDraft>(
  key: K,
  value: SendingProfileDraft[K]
) => void;

export type SendingProfileErrors = Partial<
  Record<keyof SendingProfileDraft, string>
>;
