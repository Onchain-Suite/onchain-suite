import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { maskKey } from "@/settings/utils/inapp-settings-format";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ClipboardDocumentIcon = hugeicon(Copy01Icon, "ClipboardDocumentIcon");

interface PublishableKeyCardProps {
  label: string;
  hint: string;
  copyAriaLabel: string;
  value: string | undefined;
  isLoading: boolean;
  revealed: boolean;
  copied: boolean;
  onCopy: (value: string) => void;
}

const PublishableKeyCard = memo(function PublishableKeyCard({
  label,
  hint,
  copyAriaLabel,
  value,
  isLoading,
  revealed,
  copied,
  onCopy,
}: PublishableKeyCardProps) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-sm font-medium text-foreground">{label}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => onCopy(value ?? "")}
          className="shrink-0"
          aria-label={copyAriaLabel}
          type="button"
        >
          {copied ? (
            <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      <code className="mt-3 block w-full break-all rounded-xl border border-border/60 bg-card px-3 py-3 font-mono text-xs text-foreground">
        {isLoading ? (
          <Skeleton className="h-4 w-44" />
        ) : revealed ? (
          (value ?? "-")
        ) : value ? (
          maskKey(value)
        ) : (
          "-"
        )}
      </code>
    </div>
  );
});

export default PublishableKeyCard;
