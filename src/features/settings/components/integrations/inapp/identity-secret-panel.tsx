import { memo } from "react";

import IdentityEnvironmentRow from "./identity-environment-row";
import IdentityRevealedSecret from "./identity-revealed-secret";
import IdentityTokenExample from "./identity-token-example";
import { IDENTITY_ENVIRONMENTS } from "@/settings/constants/inapp-identity";
import type { InAppCopyKind } from "@/settings/constants/inapp-settings";
import { useRotateConfirmation } from "@/settings/hooks/use-rotate-confirmation";
import type {
  IdentitySecretEnvironment,
  IdentitySecretStatus,
  RotatedIdentitySecret,
} from "@/settings/utils/inapp-identity";

interface IdentitySecretPanelProps {
  status: IdentitySecretStatus | undefined;
  isLoading: boolean;
  isError: boolean;
  rotatingEnvironment: IdentitySecretEnvironment | null;
  revealed: RotatedIdentitySecret | null;
  copied: InAppCopyKind | null;
  onRotate: (environment: IdentitySecretEnvironment) => void;
  onDismissRevealed: () => void;
  onCopy: (kind: InAppCopyKind, value: string) => Promise<void>;
}

const IdentitySecretPanel = memo(function IdentitySecretPanel({
  status,
  isLoading,
  isError,
  rotatingEnvironment,
  revealed,
  copied,
  onRotate,
  onDismissRevealed,
  onCopy,
}: IdentitySecretPanelProps) {
  const { confirming, requestRotate } = useRotateConfirmation(onRotate);
  const copyValue = (kind: InAppCopyKind, value: string) => {
    onCopy(kind, value).catch(() => undefined);
  };

  return (
    <div className="space-y-4 rounded-xl border border-border/60 bg-muted/20 p-4">
      <p className="text-sm text-muted-foreground">
        Your server signs a short token for each logged-in user with this
        secret. Keep it on your server only: never in a browser, an app bundle
        or a repository.
      </p>

      {revealed ? (
        <IdentityRevealedSecret
          revealed={revealed}
          copied={copied === "secret"}
          onCopy={(secret) => copyValue("secret", secret)}
          onDismiss={onDismissRevealed}
        />
      ) : null}

      <div className="space-y-3">
        {IDENTITY_ENVIRONMENTS.map(({ value, label, hint }) => (
          <IdentityEnvironmentRow
            key={value}
            environment={value}
            label={label}
            hint={hint}
            state={status?.[value]}
            isLoading={isLoading}
            confirming={confirming === value}
            rotatingEnvironment={rotatingEnvironment}
            onRotate={requestRotate}
          />
        ))}
      </div>

      <IdentityTokenExample
        copied={copied === "snippet"}
        onCopy={(snippet) => copyValue("snippet", snippet)}
      />

      {isError ? (
        <div className="text-sm text-destructive">
          Failed to load the user signing secret status
        </div>
      ) : null}
    </div>
  );
});

export default IdentitySecretPanel;
