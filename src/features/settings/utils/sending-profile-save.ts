import { SENDING_PROFILE_TOASTS } from "@/settings/constants/sending-profile";
import type { UpdateSendingProfileBody } from "@/settings/contracts";
import type { SendingProfileErrors } from "@/settings/types/sending-profile-form";

/** Whether the form may be submitted: editable, valid and something to send. */
export function canSaveSendingProfile(
  canEdit: boolean,
  errors: SendingProfileErrors,
  body: UpdateSendingProfileBody
): boolean {
  return (
    canEdit && Object.keys(errors).length === 0 && Object.keys(body).length > 0
  );
}

/** The toast after a save: nudges when the backend still lists missing fields. */
export const sendingProfileSavedMessage = (missing: readonly string[]) =>
  missing.length > 0
    ? SENDING_PROFILE_TOASTS.savedIncomplete
    : SENDING_PROFILE_TOASTS.submitted;
