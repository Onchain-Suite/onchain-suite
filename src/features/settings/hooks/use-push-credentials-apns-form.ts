import { useState } from "react";

import { usePushCredentialsFileText } from "./use-push-credentials-file-text";
import { useApnsSaveMutation } from "./use-push-credentials-mutations";
import { APNS_ERROR_MESSAGES } from "@/settings/constants/push-credentials";
import type { PushCredential } from "@/settings/push-credentials.service";
import {
  apnsDraftFromCredential,
  buildApnsInput,
  isApnsDraftValid,
} from "@/settings/utils/push-credentials-format";

interface UsePushCredentialsApnsFormArgs {
  existing: PushCredential | null;
  orgId?: string;
  onSaved: () => void;
  onClose: () => void;
}

export function usePushCredentialsApnsForm({
  existing,
  orgId,
  onSaved,
  onClose,
}: UsePushCredentialsApnsFormArgs) {
  const initial = apnsDraftFromCredential(existing);
  const key = usePushCredentialsFileText(APNS_ERROR_MESSAGES.readFile);
  const [keyId, setKeyId] = useState(initial.keyId);
  const [teamId, setTeamId] = useState(initial.teamId);
  const [bundleId, setBundleId] = useState(initial.bundleId);
  const [sandbox, setSandbox] = useState(initial.sandbox);
  const [result, setResult] = useState<PushCredential | null>(null);

  const mutation = useApnsSaveMutation({
    orgId,
    onSaved,
    onResult: setResult,
    onFailed: () => setResult(null),
    onClose,
  });

  const draft = {
    privateKey: key.text,
    keyId,
    teamId,
    bundleId,
    sandbox,
  };
  const valid = isApnsDraftValid(draft);
  const submit = () => mutation.mutate(buildApnsInput(draft));

  const onKeyText = (value: string) => {
    key.setText(value);
    key.setFileName(null);
  };

  return {
    privateKey: key.text,
    fileName: key.fileName,
    onFile: key.onFile,
    onKeyText,
    keyId,
    setKeyId,
    teamId,
    setTeamId,
    bundleId,
    setBundleId,
    sandbox,
    setSandbox,
    result,
    valid,
    isPending: mutation.isPending,
    submit,
  };
}
