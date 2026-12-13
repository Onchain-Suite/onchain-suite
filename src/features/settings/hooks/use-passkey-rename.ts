"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { PasskeyRecord } from "@/lib/passkey";

import { PASSKEY_TOASTS } from "@/settings/constants/passkeys";
import { resolvePasskeyRename } from "@/settings/utils/passkeys";

interface UsePasskeyRenameOptions {
  passkey: PasskeyRecord;
  onRename: (id: string, name: string) => void;
}

/** The inline rename editor of one passkey row: draft text and save/cancel. */
export function usePasskeyRename({
  passkey,
  onRename,
}: UsePasskeyRenameOptions) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(passkey.name ?? "");

  const startEditing = () => setIsEditing(true);
  const cancel = () => {
    setIsEditing(false);
    setDraftName(passkey.name ?? "");
  };
  const submit = () => {
    const outcome = resolvePasskeyRename(draftName, passkey.name);
    if (outcome.kind === "empty") {
      toast.error(PASSKEY_TOASTS.emptyName);
      return;
    }
    setIsEditing(false);
    if (outcome.kind === "rename") onRename(passkey.id, outcome.name);
  };

  return { isEditing, draftName, setDraftName, startEditing, cancel, submit };
}
