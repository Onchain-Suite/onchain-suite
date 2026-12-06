import { useState } from "react";
import { toast } from "sonner";

import { usePushCredentialsFileText } from "./use-push-credentials-file-text";
import { useFcmSaveMutation } from "./use-push-credentials-mutations";
import { FCM_ERROR_MESSAGES } from "@/settings/constants/push-credentials";
import type { PushCredential } from "@/settings/push-credentials.service";
import { parseFcmServiceAccount } from "@/settings/utils/push-credentials-format";

interface UsePushCredentialsFcmFormArgs {
  orgId?: string;
  onSaved: () => void;
  onClose: () => void;
}

export function usePushCredentialsFcmForm({
  orgId,
  onSaved,
  onClose,
}: UsePushCredentialsFcmFormArgs) {
  const json = usePushCredentialsFileText(FCM_ERROR_MESSAGES.readFile);
  const [result, setResult] = useState<PushCredential | null>(null);

  const mutation = useFcmSaveMutation({
    orgId,
    onSaved,
    onResult: setResult,
    onFailed: () => setResult(null),
    onClose,
  });

  const submit = () => {
    const parsed = parseFcmServiceAccount(json.text);
    if (!parsed.ok) {
      toast.error(FCM_ERROR_MESSAGES[parsed.reason]);
      return;
    }
    mutation.mutate(parsed.serviceAccount);
  };

  return {
    json: json.text,
    setJson: json.setText,
    fileName: json.fileName,
    onFile: json.onFile,
    clearFile: json.clear,
    result,
    canSubmit: json.text.trim().length > 0,
    isPending: mutation.isPending,
    submit,
  };
}
