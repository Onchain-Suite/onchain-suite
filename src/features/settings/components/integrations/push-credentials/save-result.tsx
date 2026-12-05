import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import {
  explainPushError,
  type PushCredential,
} from "@/settings/push-credentials.service";

interface SaveResultProps {
  cred: PushCredential;
}

/** Shared inline result after a save: verified (success) or saved-not-working. */
export function SaveResult({ cred }: SaveResultProps) {
  const friendly = explainPushError(cred.lastError);
  if (cred.verified) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-bg p-3 text-sm text-success">
        <Icon icon={CheckmarkCircle02Icon} className="size-4 shrink-0" />
        Connected - the credential verified with the provider.
      </div>
    );
  }
  return (
    <div className="space-y-1.5 rounded-lg border border-warning/30 bg-warning-bg p-3 text-sm text-warning">
      <p className="font-medium">Saved, but not working yet.</p>
      {friendly ? <p>{friendly}</p> : null}
      {cred.lastError ? (
        <p className="font-mono text-xs opacity-80">{cred.lastError}</p>
      ) : null}
    </div>
  );
}
