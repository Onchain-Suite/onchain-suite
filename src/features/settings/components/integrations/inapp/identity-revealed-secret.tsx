import { Button } from "@/components/ui/button";

import IdentityCopyButton from "./identity-copy-button";
import type { RotatedIdentitySecret } from "@/settings/utils/inapp-identity";

interface IdentityRevealedSecretProps {
  revealed: RotatedIdentitySecret;
  copied: boolean;
  onCopy: (secret: string) => void;
  onDismiss: () => void;
}

/** The one-time view of a freshly created secret. */
const IdentityRevealedSecret = ({
  revealed,
  copied,
  onCopy,
  onDismiss,
}: IdentityRevealedSecretProps) => (
  <div
    role="status"
    className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4"
  >
    <p className="text-sm font-medium text-foreground">
      New {revealed.environment} secret. Copy it now: it will not be shown
      again.
    </p>
    <div className="flex items-start gap-2">
      <code className="block w-full break-all rounded-xl border border-border/60 bg-card px-3 py-3 font-mono text-xs text-foreground">
        {revealed.secret}
      </code>
      <IdentityCopyButton
        label="Copy user signing secret"
        done={copied}
        onClick={() => onCopy(revealed.secret)}
      />
    </div>
    <Button size="sm" type="button" onClick={onDismiss}>
      I have stored it
    </Button>
  </div>
);

export default IdentityRevealedSecret;
