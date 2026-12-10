import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { memo, useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { formatDateTime } from "@/lib/date";

import type { InAppCopyKind } from "@/settings/constants/inapp-settings";
import {
  type IdentitySecretEnvironment,
  type IdentitySecretStatus,
  type RotatedIdentitySecret,
  USER_TOKEN_SNIPPET,
} from "@/settings/utils/inapp-identity";

const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const CopyIcon = hugeicon(Copy01Icon, "CopyIcon");

interface EnvironmentRow {
  value: IdentitySecretEnvironment;
  label: string;
  hint: string;
}

const ENVIRONMENTS: EnvironmentRow[] = [
  {
    value: "production",
    label: "Production",
    hint: "Verifies tokens sent with your pk_live_ key.",
  },
  {
    value: "development",
    label: "Development",
    hint: "Verifies tokens sent with your pk_test_ key.",
  },
];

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

interface CopyButtonProps {
  label: string;
  done: boolean;
  onClick: () => void;
}

const CopyButton = ({ label, done, onClick }: CopyButtonProps) => (
  <Button
    variant="outline"
    size="icon"
    type="button"
    className="shrink-0"
    aria-label={label}
    onClick={onClick}
  >
    {done ? (
      <CheckIcon className="h-4 w-4 text-primary" aria-hidden="true" />
    ) : (
      <CopyIcon className="h-4 w-4" aria-hidden="true" />
    )}
  </Button>
);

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
  // Rotating a live secret breaks every token already signed with it, so the
  // first click only asks; the second one rotates.
  const [confirming, setConfirming] =
    useState<IdentitySecretEnvironment | null>(null);

  const handleRotate = (
    env: IdentitySecretEnvironment,
    configured: boolean
  ) => {
    if (configured && confirming !== env) {
      setConfirming(env);
      return;
    }
    setConfirming(null);
    onRotate(env);
  };

  return (
    <div className="space-y-4 rounded-xl border border-border/60 bg-muted/20 p-4">
      <p className="text-sm text-muted-foreground">
        Your server signs a short token for each logged-in user with this
        secret. Keep it on your server only: never in a browser, an app bundle
        or a repository.
      </p>

      {revealed ? (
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
            <CopyButton
              label="Copy user signing secret"
              done={copied === "secret"}
              onClick={() => {
                onCopy("secret", revealed.secret).catch(() => undefined);
              }}
            />
          </div>
          <Button size="sm" type="button" onClick={onDismissRevealed}>
            I have stored it
          </Button>
        </div>
      ) : null}

      <div className="space-y-3">
        {ENVIRONMENTS.map(({ value, label, hint }) => {
          const state = status?.[value];
          const configured = Boolean(state?.configured);
          const busy = rotatingEnvironment === value;
          return (
            <div
              key={value}
              className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                <div className="mt-2 text-xs text-muted-foreground">
                  {isLoading ? (
                    <Skeleton className="h-4 w-40" />
                  ) : configured ? (
                    <>
                      Ends in{" "}
                      <span className="font-mono text-foreground">
                        {state?.hint ?? "????"}
                      </span>
                      {state?.rotatedAt
                        ? ` · created ${formatDateTime(state.rotatedAt)}`
                        : null}
                    </>
                  ) : (
                    "Not created yet"
                  )}
                </div>
                {confirming === value ? (
                  <p className="mt-2 text-xs text-destructive">
                    Rotating invalidates every user token signed with the
                    current secret right away. Click again to rotate.
                  </p>
                ) : null}
              </div>
              <Button
                variant={confirming === value ? "destructive" : "outline"}
                size="sm"
                type="button"
                className="shrink-0"
                disabled={isLoading || busy || Boolean(rotatingEnvironment)}
                onClick={() => handleRotate(value, configured)}
              >
                {busy
                  ? "Working…"
                  : confirming === value
                    ? "Confirm rotate"
                    : configured
                      ? "Rotate"
                      : "Create secret"}
              </Button>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-foreground">
            Sign a user token on your server
          </p>
          <CopyButton
            label="Copy user token example"
            done={copied === "snippet"}
            onClick={() => {
              onCopy("snippet", USER_TOKEN_SNIPPET).catch(() => undefined);
            }}
          />
        </div>
        <pre className="overflow-x-auto rounded-xl border border-border/60 bg-card px-3 py-3 font-mono text-xs text-foreground">
          {USER_TOKEN_SNIPPET}
        </pre>
      </div>

      {isError ? (
        <div className="text-sm text-destructive">
          Failed to load the user signing secret status
        </div>
      ) : null}
    </div>
  );
});

export default IdentitySecretPanel;
