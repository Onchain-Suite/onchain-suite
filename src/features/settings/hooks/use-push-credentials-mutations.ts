import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  APNS_ERROR_MESSAGES,
  FCM_ERROR_MESSAGES,
} from "@/settings/constants/push-credentials";
import {
  type ApnsInput,
  type PushCredential,
  pushCredentialsService,
  type PushProvider,
} from "@/settings/push-credentials.service";

interface SaveMutationOptions {
  orgId?: string;
  onSaved: () => void;
  onResult: (cred: PushCredential) => void;
  /** Called when the save errors, so callers can drop a stale result. */
  onFailed?: () => void;
  onClose: () => void;
}

export function useApnsSaveMutation({
  orgId,
  onSaved,
  onResult,
  onFailed,
  onClose,
}: SaveMutationOptions) {
  return useMutation({
    mutationFn: (input: ApnsInput) =>
      pushCredentialsService.updateApns(input, orgId),
    onSuccess: (cred) => {
      onSaved();
      onResult(cred);
      if (cred.verified) {
        toast.success(APNS_ERROR_MESSAGES.connected);
        onClose();
      } else {
        toast.warning(APNS_ERROR_MESSAGES.unverified);
      }
    },
    onError: (e) => {
      onFailed?.();
      toast.error(e instanceof Error ? e.message : APNS_ERROR_MESSAGES.save);
    },
  });
}

export function useFcmSaveMutation({
  orgId,
  onSaved,
  onResult,
  onFailed,
  onClose,
}: SaveMutationOptions) {
  return useMutation({
    mutationFn: (serviceAccount: Record<string, unknown>) =>
      pushCredentialsService.updateFcm(serviceAccount, orgId),
    onSuccess: (cred) => {
      onSaved();
      onResult(cred);
      if (cred.verified) {
        toast.success(FCM_ERROR_MESSAGES.connected);
        onClose();
      } else {
        toast.warning(FCM_ERROR_MESSAGES.unverified);
      }
    },
    onError: (e) => {
      onFailed?.();
      toast.error(e instanceof Error ? e.message : FCM_ERROR_MESSAGES.save);
    },
  });
}

interface RemoveMutationOptions {
  orgId?: string;
  onDone: () => void;
  onClose: () => void;
}

export function useRemoveCredentialMutation({
  orgId,
  onDone,
  onClose,
}: RemoveMutationOptions) {
  return useMutation({
    mutationFn: (p: PushProvider) => pushCredentialsService.remove(p, orgId),
    onSuccess: () => {
      onDone();
      toast.success("Credential removed.");
      onClose();
    },
    onError: (e) =>
      toast.error(e instanceof Error ? e.message : "Couldn't remove it."),
  });
}
