import { Alert02Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { formatDateTime } from "@/lib/date";

import { StatusPill } from "@/settings/components/settings-card";
import {
  explainPushError,
  type PushCredential,
} from "@/settings/push-credentials.service";

interface ProviderRowProps {
  title: string;
  loading: boolean;
  cred: PushCredential | null;
  summary: string | null;
  onSetUp: () => void;
  onRemove: () => void;
}

function ProviderStatus({
  loading,
  cred,
}: Pick<ProviderRowProps, "loading" | "cred">) {
  if (loading) return null;
  if (!cred) return <StatusPill tone="neutral">Not configured</StatusPill>;
  if (cred.verified) return <StatusPill tone="success">Connected</StatusPill>;
  return <StatusPill tone="pending">Saved, but not working</StatusPill>;
}

/** One provider's installed state + actions (or a "Set up" prompt). */
export const ProviderRow = memo(function ProviderRow({
  title,
  loading,
  cred,
  summary,
  onSetUp,
  onRemove,
}: ProviderRowProps) {
  const friendly = explainPushError(cred?.lastError ?? null);
  return (
    <div className="rounded-xl border border-border/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon
            icon={SmartPhone01Icon}
            className="size-4 text-muted-foreground"
          />
          <span className="text-sm font-medium text-foreground">{title}</span>
          <ProviderStatus loading={loading} cred={cred} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onSetUp}>
            {cred ? "Replace" : "Set up"}
          </Button>
          {cred ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={onRemove}
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {cred ? (
        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
          {summary ? <p className="text-foreground">{summary}</p> : null}
          <p>
            Key{" "}
            <span className="font-mono text-foreground">
              {cred.fingerprint}
            </span>
            {cred.updatedAt
              ? ` · uploaded ${formatDateTime(cred.updatedAt)}`
              : ""}
          </p>
          {!cred.verified && cred.lastError ? (
            <div className="flex gap-2 rounded-lg border border-warning/30 bg-warning-bg p-2.5 text-warning">
              <Icon icon={Alert02Icon} className="mt-0.5 size-3.5 shrink-0" />
              <span>
                {friendly ? <span className="block">{friendly}</span> : null}
                <span className="mt-0.5 block font-mono opacity-80">
                  {cred.lastError}
                </span>
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
