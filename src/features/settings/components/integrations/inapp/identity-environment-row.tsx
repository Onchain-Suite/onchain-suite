import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { formatDateTime } from "@/lib/date";

import type {
  IdentitySecretEnvironment,
  IdentitySecretState,
} from "@/settings/utils/inapp-identity";

interface IdentityEnvironmentRowProps {
  environment: IdentitySecretEnvironment;
  label: string;
  hint: string;
  state: IdentitySecretState | undefined;
  isLoading: boolean;
  confirming: boolean;
  /** The environment being rotated right now, if any (locks every row). */
  rotatingEnvironment: IdentitySecretEnvironment | null;
  onRotate: (
    environment: IdentitySecretEnvironment,
    configured: boolean
  ) => void;
}

const buttonLabel = (
  busy: boolean,
  confirming: boolean,
  configured: boolean
): string => {
  if (busy) return "Working…";
  if (confirming) return "Confirm rotate";
  return configured ? "Rotate" : "Create secret";
};

const IdentityEnvironmentRow = ({
  environment,
  label,
  hint,
  state,
  isLoading,
  confirming,
  rotatingEnvironment,
  onRotate,
}: IdentityEnvironmentRowProps) => {
  const configured = Boolean(state?.configured);
  const busy = rotatingEnvironment === environment;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between">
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
        {confirming ? (
          <p className="mt-2 text-xs text-destructive">
            Rotating invalidates every user token signed with the current secret
            right away. Click again to rotate.
          </p>
        ) : null}
      </div>
      <Button
        variant={confirming ? "destructive" : "outline"}
        size="sm"
        type="button"
        className="shrink-0"
        disabled={isLoading || busy || Boolean(rotatingEnvironment)}
        onClick={() => onRotate(environment, configured)}
      >
        {buttonLabel(busy, confirming, configured)}
      </Button>
    </div>
  );
};

export default IdentityEnvironmentRow;
