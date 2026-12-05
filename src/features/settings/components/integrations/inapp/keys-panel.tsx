import { ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { memo, useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import PublishableKeyCard from "./publishable-key-card";
import type { InAppCopyKind } from "@/settings/constants/inapp-settings";
import type { InAppStatus } from "@/settings/utils/inapp-status";

const EyeIcon = hugeicon(ViewIcon, "EyeIcon");
const EyeSlashIcon = hugeicon(ViewOffIcon, "EyeSlashIcon");

interface KeysPanelProps {
  keys: InAppStatus["publishableKeys"];
  isLoading: boolean;
  isError: boolean;
  copied: InAppCopyKind | null;
  onCopy: (kind: InAppCopyKind, value: string) => Promise<void>;
}

const KeysPanel = memo(function KeysPanel({
  keys,
  isLoading,
  isError,
  copied,
  onCopy,
}: KeysPanelProps) {
  const [revealed, setRevealed] = useState(false);
  const copyKey = useStableCallback((value: string) => {
    onCopy("pk", value).catch(() => undefined);
  });

  return (
    <div className="space-y-4 rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Use these in client environments that only need public access.
        </p>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setRevealed((v) => !v)}
          className="shrink-0"
          aria-label="Toggle publishable key visibility"
          type="button"
        >
          {revealed ? (
            <EyeSlashIcon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <EyeIcon className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>

      <div className="space-y-4">
        <PublishableKeyCard
          label="Production"
          hint="Recommended for live traffic."
          copyAriaLabel="Copy production publishable key"
          value={keys.production}
          isLoading={isLoading}
          revealed={revealed}
          copied={copied === "pk"}
          onCopy={copyKey}
        />
        <PublishableKeyCard
          label="Test"
          hint="Use this while validating non-production flows."
          copyAriaLabel="Copy test publishable key"
          value={keys.test}
          isLoading={isLoading}
          revealed={revealed}
          copied={copied === "pk"}
          onCopy={copyKey}
        />
      </div>

      {isError ? (
        <div className="text-sm text-destructive">Failed to load status</div>
      ) : null}
    </div>
  );
});

export default KeysPanel;
