"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { deletePasskey, registerPasskey, renamePasskey } from "@/lib/passkey";

import { PASSKEY_ERRORS, PASSKEY_TOASTS } from "@/settings/constants/passkeys";
import { securityKeys } from "@/settings/security.queries";
import { passkeyErrorMessage } from "@/settings/utils/passkeys";

interface RenamePasskeyVars {
  id: string;
  name: string;
}

interface UsePasskeyMutationsOptions {
  /** Called after a passkey is registered, so the add form can close. */
  onAdded: () => void;
}

/** Register, rename and delete a passkey; each refreshes the passkey list. */
export function usePasskeyMutations({ onAdded }: UsePasskeyMutationsOptions) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: securityKeys.passkeys() });

  const add = useMutation({
    mutationFn: (name: string) => registerPasskey(name),
    onSuccess: () => {
      toast.success(PASSKEY_TOASTS.added);
      onAdded();
      invalidate();
    },
    onError: (error: unknown) => {
      toast.error(passkeyErrorMessage(error, PASSKEY_ERRORS.add));
    },
  });

  const rename = useMutation({
    mutationFn: ({ id, name }: RenamePasskeyVars) => renamePasskey(id, name),
    onSuccess: () => {
      toast.success(PASSKEY_TOASTS.renamed);
      invalidate();
    },
    onError: (error: unknown) => {
      toast.error(passkeyErrorMessage(error, PASSKEY_ERRORS.rename));
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deletePasskey(id),
    onSuccess: () => {
      toast.success(PASSKEY_TOASTS.removed);
      invalidate();
    },
    onError: (error: unknown) => {
      toast.error(passkeyErrorMessage(error, PASSKEY_ERRORS.remove));
    },
  });

  return { add, rename, remove };
}
