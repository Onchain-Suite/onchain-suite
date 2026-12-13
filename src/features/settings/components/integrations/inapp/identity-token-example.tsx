import IdentityCopyButton from "./identity-copy-button";
import { USER_TOKEN_SNIPPET } from "@/settings/utils/inapp-identity";

interface IdentityTokenExampleProps {
  copied: boolean;
  onCopy: (snippet: string) => void;
}

const IdentityTokenExample = ({
  copied,
  onCopy,
}: IdentityTokenExampleProps) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm font-medium text-foreground">
        Sign a user token on your server
      </p>
      <IdentityCopyButton
        label="Copy user token example"
        done={copied}
        onClick={() => onCopy(USER_TOKEN_SNIPPET)}
      />
    </div>
    <pre className="overflow-x-auto rounded-xl border border-border/60 bg-card px-3 py-3 font-mono text-xs text-foreground">
      {USER_TOKEN_SNIPPET}
    </pre>
  </div>
);

export default IdentityTokenExample;
